#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Werkt data/regelgeving.json bij met de actuele stand van AI Act, NIS2 en GPAI.

Waarom dit bestaat: /frisse-blik toonde compliance-datums die in de HTML zelf
stonden, met een knop die vanuit de browser de Anthropic API aanriep. Die browser
heeft geen sleutel, dus dat werkte op de live site nooit. Het bijwerken gebeurt
nu hier, server-side, en de pagina leest alleen nog data/regelgeving.json.

Draait wekelijks via .github/workflows/regelgeving-bijwerken.yml.
Faalt hij, dan mailt GitHub dat naar de eigenaar van de repo — dat is het signaal
dat de datums op de pagina niet meer gecontroleerd zijn.
"""
import json, os, sys, urllib.error, urllib.request, datetime, re

BESTAND = 'data/regelgeving.json'
BRONSTATE = 'data/regulatory-source-state.json'
# Owner directive 2026-11-03: all AI inference runs through OpenAI.
MODEL = 'gpt-6.1-terra'

VRAAG = (
    "Je bent een compliance-onderzoeker. Zoek op internet de ACTUELE status (vandaag: {vandaag}) van: "
    "(1) EU AI Act-deadlines incl. Digital Omnibus (hoog-risico Annex III/I, transparantie art. 50, "
    "watermerken, nieuwe verboden) — vermeld expliciet of wijzigingen definitief zijn aangenomen; "
    "(2) de Nederlandse Cyberbeveiligingswet (NIS2): parlementaire status en (verwachte) "
    "inwerkingtredingsdatum; (3) GPAI-verplichtingen en handhaving (incl. bestaande modellen, "
    "2 aug 2027). Zet nergens links, URLs of bronverwijzingen in de tekstvelden. "
    "Antwoord met UITSLUITEND geldige JSON (geen markdown) in exact dit schema: "
    '{{"peildatum":"<d maand jjjj>","peildatumISO":"<jjjj-mm-dd>","omnibusStatus":"<een zin>",'
    '"deadlines":[{{"date":"jjjj-mm-dd","label":"<omschrijving, vermeld uitgesteld waar van toepassing>",'
    '"kort":"<max 4 woorden>"}}],"fines":{{"aiActLow":3,"aiActHigh":7,"nis2":2}}}} '
    "Eisen: 5-9 deadlines, chronologisch, alleen met bronnen onderbouwde data; bij onzekerheid het "
    "woord verwacht in het label. Laat verlopen datums staan alleen als ze nog dit jaar spelen."
    " De lezer heeft een mkb-bedrijf: laat datums weg die alleen overheidsinstanties of grootschalige "
    "EU-IT-systemen raken."
)


def geldig(d):
    if not isinstance(d, dict):
        return 'geen object'
    for veld in ('peildatum', 'peildatumISO', 'deadlines'):
        if veld not in d:
            return 'veld %s ontbreekt' % veld
    if not re.match(r'^\d{4}-\d{2}-\d{2}$', str(d['peildatumISO'])):
        return 'peildatumISO onjuist'
    if not isinstance(d['deadlines'], list) or not (4 <= len(d['deadlines']) <= 9):
        return 'aantal deadlines buiten 4-9'
    for x in d['deadlines']:
        if not re.match(r'^\d{4}-\d{2}-\d{2}$', str(x.get('date', ''))):
            return 'deadline zonder geldige datum'
        if not x.get('label') or not x.get('kort'):
            return 'deadline zonder label of kort'
    return None


# A citation the web search tool appends to a sentence: " ([host](url))".
CITATION = re.compile(r'\s*\(?\[[^\]]*\]\(https?://[^)\s]*\)\)?')


def zonder_citaties(value):
    """Remove web search citations from every text field."""
    if isinstance(value, str):
        return CITATION.sub('', value).strip()
    if isinstance(value, list):
        return [zonder_citaties(item) for item in value]
    if isinstance(value, dict):
        return {key: zonder_citaties(item) for key, item in value.items()}
    return value


def verlies(oud, nieuw, vandaag):
    """Deterministic checks the model answer may never override."""
    if 'http' in json.dumps(nieuw, ensure_ascii=False):
        return 'tekstveld bevat nog een link'
    nieuwe_datums = {x['date'] for x in nieuw['deadlines']}
    weg = sorted(x['date'] for x in oud.get('deadlines', [])
                 if x['date'] >= vandaag.isoformat() and x['date'] not in nieuwe_datums)
    if weg:
        return 'toekomstige deadline verdwenen: %s' % ', '.join(weg)
    return None


def bevestigd(oud, nieuw, vandaag):
    """True when the answer confirms the published dates.

    The model words the same law differently every week. Without this check each
    run proposed new sentences for the public page that nobody had compared with
    the source, and the real result of the check never went live.
    """
    oude = {x['date'] for x in oud.get('deadlines', [])}
    nieuwe = {x['date'] for x in nieuw['deadlines']}
    toekomst = {d for d in oude if d >= vandaag.isoformat()}
    return bool(oude) and nieuwe <= oude and toekomst <= nieuwe


def output_text(response):
    """Return the text of a completed OpenAI Responses API result."""
    if response.get('status') != 'completed':
        raise RuntimeError('OPENAI_REGULATION_RESPONSE_INCOMPLETE')
    items = response.get('output', [])
    # An answer without a web search would be model memory, not a current check.
    if not any(item.get('type') == 'web_search_call' for item in items):
        raise RuntimeError('OPENAI_REGULATION_WEB_SEARCH_MISSING')
    text = ''.join(part.get('text', '') for item in items for part in item.get('content') or []
                   if part.get('type') == 'output_text')
    if not text.strip():
        raise RuntimeError('OPENAI_REGULATION_EMPTY_RESPONSE')
    return text


def main():
    sleutel = os.environ.get('OPENAI_API_KEY', '').strip()
    if not sleutel:
        print('GEEN SLEUTEL: zet OPENAI_API_KEY als repository secret. '
              'Zonder die sleutel kan de regelgeving niet gecontroleerd worden.')
        return 1

    vandaag = datetime.date.today()
    bronstate = {}
    if os.path.exists(BRONSTATE):
        bronstate = json.load(open(BRONSTATE, encoding='utf-8'))
    baseline = {
        k: {'framework': v.get('framework'), 'authority': v.get('authority'), 'url': v.get('url'),
            'contentSha256': v.get('contentSha256'), 'checkedAt': v.get('checkedAt')}
        for k, v in bronstate.get('sources', {}).items()
    }
    vraag = VRAAG.format(vandaag=vandaag.strftime('%-d %B %Y'))
    vraag += "\nCANONIEKE OFFICIELE BRONBASELINE (gebruik deze als provenance; verzin geen bronstatus): " + json.dumps(baseline, ensure_ascii=False)
    body = json.dumps({
        'model': MODEL,
        'max_output_tokens': 12000,
        'max_tool_calls': 8,
        'store': False,
        'tools': [{'type': 'web_search'}],
        'tool_choice': 'required',
        'input': vraag,
    }).encode('utf-8')

    req = urllib.request.Request(
        'https://api.openai.com/v1/responses', data=body,
        headers={'content-type': 'application/json', 'authorization': 'Bearer ' + sleutel})
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            antwoord = json.load(r)
    except urllib.error.HTTPError as error:
        # The provider body names the cause (credit, model, parameter); never print headers.
        detail = error.read().decode('utf-8', 'replace')[:600]
        print('OPENAI_REGULATION_HTTP_%s: %s' % (error.code, detail))
        return 1

    tekst = output_text(antwoord)
    tekst = tekst.replace('```json', '').replace('```', '')
    nieuw = zonder_citaties(json.loads(tekst[tekst.index('{'):tekst.rindex('}') + 1]))

    fout = geldig(nieuw)
    if fout:
        print('ANTWOORD AFGEKEURD: %s' % fout)
        print(tekst[:800])
        return 1

    # peildatum mag nooit in de toekomst liggen of ouder zijn dan vandaag - 7
    peil = datetime.date.fromisoformat(nieuw['peildatumISO'])
    if peil > vandaag or (vandaag - peil).days > 7:
        nieuw['peildatumISO'] = vandaag.isoformat()
        nieuw['peildatum'] = vandaag.strftime('%-d %B %Y')

    oud = {}
    if os.path.exists(BESTAND):
        oud = json.load(open(BESTAND, encoding='utf-8'))

    # Statistics and fine amounts have no verified source in this run: never take
    # them from the model, the published values stay.
    for veld in ('stats', 'fines'):
        nieuw.pop(veld, None)

    fout = verlies(oud, nieuw, vandaag)
    if fout:
        print('ANTWOORD AFGEKEURD: %s' % fout)
        return 1

    if bevestigd(oud, nieuw, vandaag):
        # Same dates: keep the published wording, record only the check itself.
        nieuw = {'peildatum': nieuw['peildatum'], 'peildatumISO': nieuw['peildatumISO']}
    else:
        nieuw['interpretationStatus'] = 'candidate_evidence_review'
    nieuw['sourceBaseline'] = baseline
    samen = dict(oud)
    samen.update(nieuw)
    if json.dumps(samen, sort_keys=True, ensure_ascii=False) == json.dumps(oud, sort_keys=True, ensure_ascii=False):
        print('Niets gewijzigd; peildatum blijft %s' % oud.get('peildatum'))
        return 0

    with open(BESTAND, 'w', encoding='utf-8') as f:
        json.dump(samen, f, ensure_ascii=False, indent=2)
        f.write('\n')

    inhoud_gewijzigd = json.dumps(oud.get('deadlines'), ensure_ascii=False) != \
        json.dumps(samen.get('deadlines'), ensure_ascii=False)
    print('Bijgewerkt naar %s%s' % (samen['peildatum'],
          ' — DE TIJDLIJN IS GEWIJZIGD' if inhoud_gewijzigd else ' (alleen peildatum)'))
    return 0


if __name__ == '__main__':
    sys.exit(main())
