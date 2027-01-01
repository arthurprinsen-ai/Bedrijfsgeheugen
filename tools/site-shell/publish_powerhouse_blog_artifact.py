#!/usr/bin/env python3
# Delivery metadata is carried by the protected PR.
import datetime as dt
import html
import json
import os
import pathlib
import re
import sys
import urllib.request
import urllib.error
from email.utils import format_datetime

ROOT = pathlib.Path(__file__).resolve().parents[2]
TEMPLATE = ROOT / "blog" / "kennis-borgen-in-je-bedrijf" / "index.html"
BLOG_INDEX = ROOT / "blog" / "index.html"
RSS = ROOT / "blog" / "rss.xml"
SITEMAP = ROOT / "sitemap.xml"
EXPORT = "https://adhjwmvyoixzjtmiroln.supabase.co/functions/v1/powerhouse-blog-export"

def fail(message):
    raise SystemExit(message)

def fetch(date):
    try:
        token = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "").strip()
        if not token:
            fail("BLOG_EXPORT_SERVICE_AUTH_NOT_CONFIGURED")
        request = urllib.request.Request(
            f"{EXPORT}?date={date}",
            headers={"Authorization": f"Bearer {token}"},
            method="GET",
        )
        with urllib.request.urlopen(request, timeout=30) as response:
            data = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as error:
        if error.code == 404:
            return None
        if error.code == 403:
            # The service-only exporter correctly rejects non-approved drafts.
            # This expected pending editorial approval is NOT a token failure;
            # never loop a traceback or bypass approval. Other 403 errors fail.
            try:
                reason = json.loads(error.read().decode('utf-8')).get('error')
            except (ValueError, UnicodeDecodeError):
                reason = None
            if reason == 'BLOG_PUBLIC_EXPORT_NOT_APPROVED':
                return None
        raise
    if not data.get("ok"):
        if data.get("error") == "NO_APPROVED_BLOG_ARTIFACT":
            return None
        fail("BLOG_EXPORT_NOT_OK")
    return data

def replace_one(text, pattern, replacement, label, flags=re.S):
    updated, count = re.subn(pattern, replacement, text, count=1, flags=flags)
    if count != 1:
        fail(f"{label}: expected one replacement, got {count}")
    return updated

def upsert_publication_entry(text, entry, identities, kind):
    pattern = r'<a\b[^>]*>.*?</a>' if kind == 'card' else r'<item\b[^>]*>.*?</item>'
    def matches(block):
        if kind == 'card':
            return any(f'href="{identity}"' in block.split('>', 1)[0] for identity in identities)
        return any(f'<link>{identity}</link>' in block for identity in identities)
    found = [m for m in re.finditer(pattern, text, re.S) if matches(m.group(0))]
    if len(found) > 1:
        fail('BLOG_DUPLICATE_PUBLICATION_REGISTRY_ENTRY')
    if found:
        m = found[0]
        return text[:m.start()] + entry + text[m.end():]
    marker = '<div class="artikelen">\n' if kind == 'card' else '<channel>\n'
    if text.count(marker) != 1:
        fail('BLOG_PUBLICATION_REGISTRY_MARKER_INVALID')
    return text.replace(marker, marker + entry + '\n\n', 1)

def inline_markdown(value):
    escaped = html.escape(value)
    escaped = re.sub(
        r'\[([^\]]+)\]\((https?://[^)]+)\)',
        lambda m: f'<a href="{html.escape(m.group(2), quote=True)}">{m.group(1)}</a>',
        escaped,
    )
    escaped = re.sub(r'\*\*([^*]+)\*\*', r'<strong>\1</strong>', escaped)
    return escaped


def seo_focus(data):
    raw = re.sub(r"\s+", " ", str(data.get("focus_keyword") or "")).strip()
    title = re.sub(r"\s+", " ", str(data.get("title") or "")).strip()
    body = re.sub(r"\s+", " ", str(data.get("body") or "")).strip()
    # A question opener is not a search topic: "Hoe Nederlandse" was being
    # extracted from a valid longer title and led to nonsensical SEO headings.
    # Prefer the first two substantive, contiguous words; never create a
    # one-word fallback that is merely a question/article/preposition.
    words = re.findall(r"[A-Za-zÀ-ÿ0-9]+", title)
    starters = {"hoe", "wat", "waarom", "wanneer", "welke", "wie",
                "de", "het", "een", "dit", "die", "als", "voor",
                # Pronouns are not a search topic either: "je Twinfield" and
                # "jouw MKB" were published as titles, keywords and headings.
                "je", "jij", "jouw", "jullie", "u", "uw", "zich", "mijn",
                "ons", "onze", "we", "wij"}
    leading = 0
    while leading < len(words) and words[leading].casefold() in starters:
        leading += 1
    meaningful = words[leading:]
    # A pronoun inside the first words is no topic either ("MKB zich").
    meaningful = [word for word in meaningful if word.casefold() not in {"je", "jij", "jouw", "jullie", "u", "uw", "zich", "mijn", "ons", "onze", "we", "wij"}]
    # "Hoe bereid je je MKB-boekhouding ..." begins with an action verb,
    # not the topic. Keep the actual noun phrase and its hyphenation.
    generic_actions = {"bereid", "bereiden", "voorbereiden", "voorbereid", "maak", "maken", "zorg", "zorgen"}
    while meaningful and meaningful[0].casefold() in generic_actions:
        meaningful = meaningful[1:]
    # Editorial verbs + prepositions are not a meaningful search topic.
    if [word.casefold() for word in meaningful[:2]] == ["publiceren", "voor"]:
        meaningful = meaningful[2:]
        while meaningful and meaningful[0].casefold() in {"de", "het", "een"}:
            meaningful = meaningful[1:]
    raw_words = re.findall(r"[A-Za-zÀ-ÿ0-9]+", raw)
    generic_focus = {"stap", "stappen", "stappenplan", "plan", "tips", "update", "gids",
                     "praktisch", "voorbereid", "voorbereiden", "introductie", "uitleg"}
    raw_ok = (raw_words and raw_words[0].casefold() not in starters | generic_focus | generic_actions
              and raw_words[-1].casefold() not in starters | generic_focus | generic_actions)
    candidates = [raw] if raw_ok else []
    # Prefer the actual connected business subjects when a title explicitly
    # describes an integration BETWEEN two systems. "Stap" or "MKB" alone is
    # not a customer search intent; both subjects must be present in source.
    if re.search(r"\b(?:integratie|koppeling|koppelen)\b", title, re.I):
        pair = re.search(
            r"\btussen\s+([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9 -]{0,35}?)\s+en\s+"
            r"([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9 -]{0,35})(?:[.,:;!?]|$)",
            title, re.I
        )
        if pair:
            exact_pair = f"{pair.group(1).strip()} en {pair.group(2).strip()}"
            if 15 <= len(exact_pair) <= 55:
                candidates.append(exact_pair)
    if len(meaningful) >= 2 and meaningful[1].casefold() not in (starters | {"op", "met", "aan", "en", "of"}):
        # Preserve the exact original hyphenated subject ONLY for an
        # action-verb question. Do not silently rewrite older Twinfield
        # and other already certified noun-phrase selection contracts.
        source_question = bool(re.match(r"(?i)^hoe bereid (?:je|jij|u)\b", title))
        pair = re.search(
            r"(?<!\w)" + re.escape(meaningful[0]) + r"[\s-]+" + re.escape(meaningful[1]) + r"(?!\w)",
            title, flags=re.I
        )
        candidates.append(pair.group(0) if source_question and pair else " ".join(meaningful[:2]))
    if meaningful and meaningful[0].casefold() not in starters:
        candidates.append(meaningful[0])
    haystack = (title + " " + body).casefold()
    for candidate in candidates:
        if candidate and candidate.casefold() in haystack:
            return candidate
    return "Bedrijfsgeheugen"

def _seo_title_raw(title, focus):
    title = re.sub(r"\s+", " ", title).strip()
    # Source-bound question-title normalization: do not turn the first verb
    # ("bereid") into a generic "wat verandert er voor jou" SEO headline.
    # The pattern only rearranges explicit subject and target from the source.
    source_title = re.sub(r"\s*\([^)]*\)\s*\??$", "", title).rstrip(" ?")
    preparation = re.fullmatch(
        r"hoe bereid (?:je|jij|u) (?:je|jouw|uw) (.+?) voor op (?:integratie|koppeling) met (.+)",
        source_title, re.I
    )
    if preparation:
        candidate = f"{preparation.group(1).strip()} koppelen aan {preparation.group(2).strip()}"
        if len(candidate) <= 60 and focus.casefold() in candidate.casefold():
            return candidate[0].upper() + candidate[1:]
    # Preserve a complete source-bound influence relation, not a truncated question.
    influence = re.fullmatch(
        r"hoe (.+?) (?:jouw|je|uw) (.+?) moeten? beïnvloeden(?:\s*:\s*.+)?",
        source_title, re.I
    )
    if influence:
        candidate = f"{influence.group(1).strip()}: invloed op {influence.group(2).strip()}"
        if 30 <= len(candidate) <= 60 and focus.casefold() in candidate.casefold():
            return candidate[0].upper() + candidate[1:]
    if focus.casefold() not in title.casefold():
        title = f"{focus}: {title}"
    if len(title) <= 60:
        return title
    # Replacing an 80-character title with "Stap: wat verandert er voor jou?"
    # destroyed the actual topic and produced a misleading SEO keyword.
    # Keep the original source-verified subjects rather than inventing a
    # generic question, date, vendor API capability or measured outcome.
    if ("integratie" in title.casefold() or "koppel" in title.casefold()) and " en " in focus.casefold():
        candidate = f"{focus[0].upper() + focus[1:]} koppelen: stappenplan mkb"
        if 30 <= len(candidate) <= 60:
            return candidate
    substantive = re.sub(
        r"(?i)^(?:stap[ -]?voor[ -]?stap|voorbereid op|praktische gids|stappenplan)\s*:\s*",
        "", title
    ).strip()
    compact = substantive[:61].rsplit(" ", 1)[0].rstrip(" ,.;:-")
    # "over", "van", "naar" ... can never end a Dutch title; the 17, 23 and 24
    # December 2026 articles shipped as "...zo houd je controle over".
    dangling = (
        r"(?i)\s+(?:en|of|tussen|voor|met|in|op|de|het|een|over|van|naar|bij|door|om|uit|tot|zonder)$",
        r"(?i)\s+(?:over|van|naar|bij|door|om|uit|tot|zonder|voor|met|op|in|aan)\s+(?:je|jouw|uw|de|het|een)$",
    )
    while compact and any(re.search(pattern, compact) for pattern in dangling):
        compact = compact.rsplit(" ", 1)[0]
    if 30 <= len(compact) <= 60 and focus.casefold() in compact.casefold():
        return compact
    return (focus[0].upper() + focus[1:] + ": praktische aanpak")[:60].rstrip(" ,.;:-")

def seo_title(title, focus):
    # A published title never starts lowercase: the focus keyword is lowercase,
    # and "focus: suffix" / "focus: title" were published as-is (20261120).
    value = _seo_title_raw(title, focus)
    return value[:1].upper() + value[1:] if value else value

def seo_meta(meta, focus):
    value = re.sub(r"\s+", " ", meta).strip()
    if focus.casefold() not in value.casefold():
        value = f"{focus}: {value}"
    if len(value) > 160:
        value = value[:157].rsplit(" ", 1)[0].rstrip(" ,.;:-") + "..."
    filler = " Praktische uitleg voor ondernemers en opdrachtgevers."
    while len(value) < 140:
        remaining = 160 - len(value)
        addition = filler[:remaining]
        value = (value + addition).strip()
        if len(addition) == 0:
            break
    if len(value) > 160:
        value = value[:160].rstrip()
    return value

def first_plain_paragraph(body):
    for block in [x.strip() for x in re.split(r"\n\s*\n", body) if x.strip()]:
        if block.startswith("#") or block == "---":
            continue
        plain = re.sub(r"\[([^\]]+)\]\((https?://[^)]+)\)", r"\1", block)
        plain = re.sub(r"\*\*([^*]+)\*\*", r"\1", plain)
        plain = re.sub(r"\s+", " ", plain).strip()
        if plain:
            return plain
    return ""

def faq_items(data):
    """Only source-authored, explicit questions qualify as FAQs.

    The first line of a section is the heading; adjacent answer text must not
    be mistaken for part of the question or copied into schema.org Question.name.
    """
    blocks = [x.strip() for x in re.split(r"\n\s*\n", data.get("body") or "") if x.strip()]
    items = []
    for i, block in enumerate(blocks):
        if not block.startswith("## "):
            continue
        lines = block.splitlines()
        question = re.sub(r"\*\*([^*]+)\*\*", r"\1", lines[0][3:]).strip()
        if not question.endswith("?") or len(question) > 130:
            continue
        answer = "\n".join(lines[1:]).strip()
        if not answer:
            for nxt in blocks[i + 1:]:
                if nxt.startswith("#"):
                    break
                if nxt != "---":
                    answer = nxt
                    break
        # List markers in an answer are structure, not text: drop them so the
        # schema.org answer and the visible FAQ never start with or contain "- ".
        answer = re.sub(r"(?m)^\s*-\s+", "", answer)
        answer = re.sub(r"\[([^\]]+)\]\((https?://[^)]+)\)", r"\1", answer)
        answer = re.sub(r"\*\*([^*]+)\*\*", r"\1", answer)
        answer = re.sub(r"\s+", " ", answer).strip()
        if answer:
            items.append((question, answer[:700]))
        if len(items) == 3:
            break
    return items


def faq_html(data):
    items = faq_items(data)
    if not items:
        return ""
    rows = ['<section class="faq-blok" aria-labelledby="faq-title"><h2 id="faq-title">Veelgestelde vragen</h2>']
    for question, answer in items:
        rows.append(f'<div class="faq-item"><h3>{html.escape(question)}</h3><p>{html.escape(answer)}</p></div>')
    rows.append("</section>")
    return "\n".join(rows)


def functional_figures(focus):
    f = html.escape(focus)
    return f"""
<figure class="artikel-figuur">
<svg role="img" viewBox="0 0 720 260" aria-labelledby="fig1title">
<title id="fig1title">{f}: van situatie naar beoordeling</title>
<rect x="20" y="70" width="190" height="110" rx="18" fill="#F4F3EF" stroke="#14171A" stroke-width="2"/>
<rect x="265" y="70" width="190" height="110" rx="18" fill="#EEF1FF" stroke="#2742D6" stroke-width="2"/>
<rect x="510" y="70" width="190" height="110" rx="18" fill="#FFF3EC" stroke="#FF4F17" stroke-width="2"/>
<path d="M210 125H265M455 125H510" stroke="#14171A" stroke-width="3"/>
<text x="115" y="120" text-anchor="middle" font-size="20" font-family="sans-serif">Feitelijke situatie</text>
<text x="360" y="120" text-anchor="middle" font-size="20" font-family="sans-serif">Criteria toetsen</text>
<text x="605" y="120" text-anchor="middle" font-size="20" font-family="sans-serif">Actie vastleggen</text>
</svg>
<figcaption>Gebruik {f} niet als papieren vinkje: beoordeel de feitelijke situatie, toets de criteria en leg de gekozen actie vast.</figcaption>
</figure>
<figure class="artikel-figuur">
<svg role="img" viewBox="0 0 720 260" aria-labelledby="fig2title">
<title id="fig2title">{f}: vier controlepunten</title>
<circle cx="115" cy="125" r="58" fill="#EEF1FF" stroke="#2742D6" stroke-width="2"/>
<circle cx="280" cy="125" r="58" fill="#F4F3EF" stroke="#14171A" stroke-width="2"/>
<circle cx="445" cy="125" r="58" fill="#FFF3EC" stroke="#FF4F17" stroke-width="2"/>
<circle cx="610" cy="125" r="58" fill="#FFF9D6" stroke="#14171A" stroke-width="2"/>
<text x="115" y="132" text-anchor="middle" font-size="18" font-family="sans-serif">Feiten</text>
<text x="280" y="132" text-anchor="middle" font-size="18" font-family="sans-serif">Afspraken</text>
<text x="445" y="132" text-anchor="middle" font-size="18" font-family="sans-serif">Risico</text>
<text x="610" y="132" text-anchor="middle" font-size="18" font-family="sans-serif">Bewijs</text>
</svg>
<figcaption>Vier vaste controlepunten voor {f}: feiten, afspraken, risico en bewijs. Zo blijft de beoordeling reproduceerbaar.</figcaption>
</figure>
"""

def body_html(data):
    blocks = [x.strip() for x in re.split(r"\n\s*\n", data["body"]) if x.strip()]
    if not blocks:
        fail("EMPTY_BLOG_BODY")
    focus_plain = seo_focus(data)
    result = [f"<h2>{html.escape(focus_plain)}: de kern</h2>"]
    lead_written = False

    def emit_block(block):
        nonlocal lead_written
        if block == "---":
            return
        if block.startswith("# "):
            return
        # A heading is only its first line. Source text often continues on the
        # next line without a blank line (the same shape faq_items accepts), so
        # the rest of the block is rendered as its own paragraph or list instead
        # of being swallowed into the heading.
        for marker, tag in (("## ", "h2"), ("### ", "h3")):
            if block.startswith(marker):
                head, _, rest = block.partition("\n")
                result.append(f"<{tag}>{inline_markdown(head[len(marker):].strip())}</{tag}>")
                if rest.strip():
                    emit_block(rest.strip())
                return
        lines = [line.strip() for line in block.splitlines() if line.strip()]
        if lines and all(line.startswith("- ") for line in lines):
            result.append("<ul>" + "".join(f"<li>{inline_markdown(line[2:].strip())}</li>" for line in lines) + "</ul>")
            return
        if len(lines) > 1 and lines[0].startswith("**") and all(line.startswith("- ") for line in lines[1:]):
            result.append(f"<p>{inline_markdown(lines[0])}</p>")
            result.append("<ul>" + "".join(f"<li>{inline_markdown(line[2:].strip())}</li>" for line in lines[1:]) + "</ul>")
            return
        if any(line.startswith("- ") for line in lines):
            # Text and list lines mixed in one block: keep each run in its own
            # element instead of leaking "- " markdown into a paragraph.
            run, is_list = [], False
            def flush():
                if not run:
                    return
                if is_list:
                    result.append("<ul>" + "".join(f"<li>{inline_markdown(x[2:].strip())}</li>" for x in run) + "</ul>")
                else:
                    result.append(f"<p>{inline_markdown(' '.join(run))}</p>")
            for line in lines:
                item = line.startswith("- ")
                if run and item != is_list:
                    flush()
                    run = []
                is_list = item
                run.append(line)
            flush()
            return
        css = ' class="lead"' if not lead_written else ""
        paragraph = block
        if not lead_written and focus_plain.casefold() not in paragraph.casefold():
            paragraph = f"{focus_plain}: {paragraph}"
        result.append(f"<p{css}>{inline_markdown(paragraph)}</p>")
        lead_written = True

    for block in blocks:
        emit_block(block)
    result.append(functional_figures(focus_plain))
    # Visible, verified source links are required for claims about laws and
    # external events; never synthesize a citation or remove the SEO proof gate.
    sources = [source for source in data.get("sources", []) if isinstance(source, dict)
               and str(source.get("url", "")).startswith("https://")]
    if sources:
        lines = ['<section class="artikel-bronnen" data-bg-evidence="publieke-bron"><h2>Bronnen en actualiteit</h2>',
                 '<p>Controleer bij veranderende wetgeving altijd de meest actuele versie van de oorspronkelijke bron.</p><ul>']
        for source in sources[:3]:
            title = html.escape(str(source.get("title") or "Oorspronkelijke bron"))
            url = html.escape(str(source["url"]), quote=True)
            lines.append(f'<li><a href="{url}" rel="noopener noreferrer">{title}</a></li>')
        lines.append('</ul></section>')
        result.append("\n".join(lines))
    if data.get("cta"):
        result.append(
            '<p class="artikel-cta">'
            + inline_markdown(data["cta"])
            + ' <a href="/frisse-blik">Bekijk de Frisse blik &rarr;</a></p>'
        )
    return "\n".join(result)

def card_excerpt(text, limit=220):
    """Cut a blog card excerpt at a word boundary instead of in the middle of a word."""
    if len(text) <= limit:
        return text
    cut = text[:limit]
    if not text[limit].isspace() and " " in cut:
        cut = cut.rsplit(" ", 1)[0]
    return cut.rstrip(" ,;:-") + "…"


def assert_rendered_body_clean(markup):
    """Fail closed when markdown list syntax or a whole section ends up inside a heading or paragraph."""
    for tag, text in re.findall(r"<(h[23]|p)(?:\s[^>]*)?>(.*?)</\1>", markup, re.S):
        plain = re.sub(r"<[^>]+>", "", text)
        if re.search(r"(?m)^\s*-\s+\S", plain):
            fail("BLOG_ARTIFACT_NOT_READER_READY:MARKDOWN_LIST_IN_" + tag.upper())
        if tag != "p" and len(plain) > 160:
            fail("BLOG_ARTIFACT_NOT_READER_READY:HEADING_TOO_LONG")


def assert_reader_ready(data, business_date=None):
    """Fail closed on author/editor instructions accidentally exported as customer copy.

    Do not quietly delete these paragraphs: such content must be corrected at the
    source, then re-exported with the same canonical evidence and obligation.
    """
    body = str(data.get("body") or "")
    title = str(data.get("title") or "")
    cta = str(data.get("cta") or "")
    if len(body.strip()) < 450:
        fail("BLOG_ARTIFACT_NOT_READER_READY:BODY_TOO_SHORT")
    # A forecast about a future opening cannot keep that tense once the named
    # event date has passed. Never silently rewrite the claim or its provenance.
    if business_date:
        months = {"januari": 1, "februari": 2, "maart": 3, "april": 4,
                  "mei": 5, "juni": 6, "juli": 7, "augustus": 8,
                  "september": 9, "oktober": 10, "november": 11, "december": 12}
        future_opening = re.compile(
            r"(?i)\b(?:waarschijnlijk|naar verwachting|verwacht)\b[^\n.!?]{0,100}?"
            r"\b(?:op|vanaf)\s+(\d{1,2})\s+("
            + "|".join(months) + r")\s+(\d{4})[^\n.!?]{0,100}?"
            r"\b(?:opengaan|openen|starten|beginnen)\b"
        )
        for match in future_opening.finditer(body):
            try:
                opening = dt.date(int(match.group(3)), months[match.group(2).lower()], int(match.group(1)))
            except ValueError:
                fail("BLOG_ARTIFACT_NOT_READER_READY:INVALID_EVENT_DATE")
            if opening < dt.date.fromisoformat(business_date):
                fail("BLOG_ARTIFACT_NOT_READER_READY:EXPIRED_FUTURE_EVENT_CLAIM")
    checks = (
        ("PUBLISH_FIRST_INSTRUCTION", body, r"(?im)^\s*Voordat u publiceert\s*:"),
        ("RELEASE_STEP", body, r"(?im)^\s*Publicatiestap\s*\(vereist (?:voor|vóór) live\)"),
        ("EDITORIAL_SEO_PLAN", body, r"(?im)^\s*Publicatie-\s*en\s*SEO-aanpak\s*\("),
        ("EDITORIAL_FOLLOWUP", body, r"(?im)^\s*Wat te publiceren als follow-up documenten\s*\("),
        ("DRAFT_PUBLICATION", body, r"(?im)Deze tekst is bedoeld als canonieke, zakelijke uitleg en publicatieversie"),
        ("EDITORIAL_SOURCE_DIRECTION", body, r"(?im)Gebruik dit als technisch bewijs voor het algemene probleem"),
        ("TITLE_DRAFT_MARKER", title, r"(?i)\((?:canonieke pagina|canonieke upgrade|concept|draft)\)"),
        ("CTA_PUBLISH_INSTRUCTION", cta, r"(?i)Voer eerst een canonieke URL-eigenaarschap-check uit"),
    )
    for code, value, pattern in checks:
        if re.search(pattern, value):
            fail("BLOG_ARTIFACT_NOT_READER_READY:" + code)


def main():
    business_date = sys.argv[1] if len(sys.argv) > 1 else dt.date.today().isoformat()
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", business_date):
        fail("INVALID_BUSINESS_DATE")
    source_snapshot = __import__("os").environ.get("POWERHOUSE_BLOG_SOURCE_SNAPSHOT", "")
    data = json.loads(pathlib.Path(source_snapshot).read_text(encoding="utf-8")) if source_snapshot else fetch(business_date)
    if source_snapshot and data is not None and data.get("run_date") != business_date:
        fail("BLOG_SOURCE_SNAPSHOT_DATE_MISMATCH")
    if data is None:
        print(f"NO_ACTION:NO_APPROVED_BLOG_ARTIFACT:{business_date}")
        return
    assert_reader_ready(data, business_date)
    slug = data["slug"]
    if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slug):
        fail("INVALID_SLUG")

    target = ROOT / "blog" / slug / "index.html"
    force_regenerate = str(__import__("os").environ.get("POWERHOUSE_BLOG_FORCE_REGENERATE", "")).lower() in ("1","true","yes")
    if target.exists() and not force_regenerate:
        print(f"NO_ACTION:{slug}")
        return

    focus_plain = seo_focus(data)
    title_plain = seo_title(data["title"], focus_plain)
    meta_plain = seo_meta(data["meta_description"], focus_plain)
    title = html.escape(title_plain)
    meta = html.escape(meta_plain, quote=True)
    focus = html.escape(focus_plain, quote=True)
    canonical = data["canonical_url"]
    template = TEMPLATE.read_text(encoding="utf-8")
    # Daily blog pages are static-first: no third-party font or analytics requests are needed for render-critical delivery.
    template = re.sub(r'<!-- Google tag \(gtag\.js\) -->.*?</script>\s*(?=<meta name="viewport")', '', template, count=1, flags=re.S)
    template = re.sub(r'<link rel="preconnect" href="https://fonts\.googleapis\.com">\s*', '', template)
    template = re.sub(r'<link rel="preconnect" href="https://fonts\.gstatic\.com" crossorigin>\s*', '', template)
    template = re.sub(r'<link rel="preload" as="style" href="https://fonts\.googleapis\.com[^"]*">\s*', '', template)
    template = re.sub(r'<link href="https://fonts\.googleapis\.com[^"]*" rel="stylesheet">\s*', '', template)
    template = re.sub(r'<script data-goatcounter="[^"]+" async src="https://gc\.zgo\.at/count\.js"></script>\s*', '', template)
    template = re.sub(r'<script src="/assets/stijl\.js" defer></script>\s*', '', template)
    template = template.replace(
        '<span class="bgvoet-links"><span>&copy; 2026 Bedrijfsgeheugen.nl</span><a href="/privacy">Privacyverklaring</a><a href="/contact">Contact</a></span>',
        '<span class="bgvoet-links"><span>&copy; 2026 Bedrijfsgeheugen.nl</span><a href="/gebruiksvoorwaarden">Algemene gebruiksvoorwaarden</a><a href="/privacy">Privacyverklaring</a><a href="/cookiebeleid">Cookiebeleid</a><a href="/systeemstatus">Systeemstatus</a><a href="/contact">Contact</a></span>'
    )
    template = replace_one(template, r"<title>.*?</title>", f"<title>{title}</title>", "title")
    template = replace_one(
        template,
        r'<meta name="description" content="[^"]*">',
        f'<meta name="description" content="{meta}">',
        "meta",
        flags=0,
    )
    template = replace_one(
        template,
        r'<link rel="canonical" href="[^"]+">',
        f'<link rel="canonical" href="{canonical}">',
        "canonical",
        flags=0,
    )
    template = replace_one(
        template,
        r'<meta name="bg-zoekwoord" content="[^"]*">',
        f'<meta name="bg-zoekwoord" content="{focus}">',
        "focus-keyword",
        flags=0,
    )
    template = replace_one(
        template,
        r'<meta property="og:title" content="[^"]*">',
        f'<meta property="og:title" content="{title}">',
        "og-title",
        flags=0,
    )
    template = replace_one(
        template,
        r'<meta property="og:description" content="[^"]*">',
        f'<meta property="og:description" content="{meta}">',
        "og-description",
        flags=0,
    )
    template = replace_one(
        template,
        r'<meta property="og:url" content="[^"]+">',
        f'<meta property="og:url" content="{canonical}">',
        "og-url",
        flags=0,
    )
    schema = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "BlogPosting",
                "headline": title_plain,
                "description": meta_plain,
                "datePublished": business_date,
                "dateModified": business_date,
                "inLanguage": "nl-NL",
                "mainEntityOfPage": canonical,
                "author": {"@type": "Person", "name": "Arthur Prinsen", "url": "https://www.bedrijfsgeheugen.nl/over-ons"},
                "publisher": {"@id": "https://www.bedrijfsgeheugen.nl/#org"},
                "articleSection": "Powerhouse",
                "keywords": focus_plain,
            },
            {
                "@type": "FAQPage",
                "mainEntity": [
                    {
                        "@type": "Question",
                        "name": question,
                        "acceptedAnswer": {"@type": "Answer", "text": answer},
                    }
                    for question, answer in faq_items(data)
                ],
            },
            {
                "@type": "BreadcrumbList",
                "itemListElement": [
                    {"@type": "ListItem", "position": 1, "name": "Home", "item": "https://www.bedrijfsgeheugen.nl/"},
                    {"@type": "ListItem", "position": 2, "name": "Blog", "item": "https://www.bedrijfsgeheugen.nl/blog/"},
                    {"@type": "ListItem", "position": 3, "name": title_plain, "item": canonical},
                ],
            },
        ],
    }
    # Do not publish fabricated/empty FAQ structured data.
    schema["@graph"] = [node for node in schema["@graph"]
                        if node.get("@type") != "FAQPage" or node.get("mainEntity")]
    schema_json = json.dumps(schema, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    template = replace_one(
        template,
        r'<script type="application/ld\+json">.*?</script>',
        f'<script type="application/ld+json">{schema_json}</script>',
        "json-ld",
    )
    template = replace_one(
        template,
        r'(<span aria-current="page">).*?(</span>)',
        rf'\1{title}\2',
        "breadcrumb",
    )
    body_markup = body_html(data)
    assert_rendered_body_clean(body_markup)
    article = (
        f'<article class="artikel" data-content-id="{html.escape(data["content_id"], quote=True)}">'
        f'<div class="artikelkop"><span class="eyebrow">Powerhouse · Dagelijkse learning</span>'
        f'<h1>{title}</h1><div class="artikelmeta"><span><time datetime="{business_date}">{business_date[8:10]}-{business_date[5:7]}-{business_date[:4]}</time></span>'
        f' · <span>Arthur Prinsen</span></div></div>'
        + body_markup
        + faq_html(data)
        + "</article>"
    )
    template = replace_one(template, r'<article class="artikel">.*?</article>', article, "article")
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(template, encoding="utf-8")

    index_text = BLOG_INDEX.read_text(encoding="utf-8")
    href = f"/blog/{slug}/"
    excerpt_raw = re.sub(r"\s+", " ", data["body"]).strip()
    excerpt = html.escape(card_excerpt(excerpt_raw))
    card = (
        f'  <a class="kaart" href="{canonical}"><span class="tag">Powerhouse</span><h2>{title}</h2>'
        f'<p>{excerpt}</p><span class="lees">Lees het artikel &rarr;</span>'
        f'<span class="datum">{business_date[8:10]}-{business_date[5:7]}-{business_date[:4]} &middot; nieuw</span></a>'
    )
    BLOG_INDEX.write_text(upsert_publication_entry(index_text, card, [href, canonical], 'card'), encoding="utf-8")

    rss = RSS.read_text(encoding="utf-8")
    pub_date = format_datetime(dt.datetime.now(dt.timezone.utc))
    item = (
        f'<item><title>{title}</title><link>{canonical}</link><guid>{canonical}</guid>'
        f'<pubDate>{pub_date}</pubDate><description>{meta}</description></item>'
    )
    RSS.write_text(upsert_publication_entry(rss, item, [canonical], 'rss'), encoding="utf-8")

    if SITEMAP.exists():
        sitemap = SITEMAP.read_text(encoding="utf-8")
        if canonical not in sitemap:
            entry = f'  <url><loc>{canonical}</loc><lastmod>{business_date}</lastmod></url>\n'
            sitemap = sitemap.replace("</urlset>", entry + "</urlset>")
            SITEMAP.write_text(sitemap, encoding="utf-8")

    print(json.dumps({
        "ok": True,
        "slug": slug,
        "content_id": data["content_id"],
        "canonical_url": canonical,
    }, ensure_ascii=False))

if __name__ == "__main__":
    main()
