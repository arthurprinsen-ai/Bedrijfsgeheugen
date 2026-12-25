# Persoonlijke LinkedIn-post van 25 december geweigerd op een leesfout — 25 december 2026

Parent #4198. Fingerprint `powerhouse|personal-linkedin|source-evidence-jsonb-text-shape|20261225-v1`.

**Oorzaak (gemeten):** de eerste Engelse post was geschreven en redactioneel goedgekeurd. De bronrij was door de orchestrator als JSON-tekst opgeslagen in plaats van als object (`jsonb_typeof = string`). De orchestrator zet dat bij het lezen terug, de laatste broncontrole in de publisher niet. Die zag dus geen bewijs en weigerde met zeven bronfouten. Lokaal nagebootst met postgres@3.4.7 op PostgreSQL 16.

**Tweede gat:** zodra de bedrijfspost klaar was, vroeg niets de geweigerde persoonlijke post opnieuw aan.

**Wat verandert:**
1. De publisher leest de bronrij via de bestaande `normalizeRecommendationEvidence` en beoordeelt daarna met dezelfde regels.
2. De orchestrator schrijft JSON als `text::jsonb`, dus altijd als object.
3. De bestaande contentlus vraagt de orchestrator hoogstens één keer per uur opnieuw, alleen vandaag, alleen als dezelfde bron de ongewijzigde controle nu doorstaat en er niets verstuurd kan zijn.

**Ongewijzigd:** bronregels, eindredactie, dubbelcontrole, onafhankelijke review, één verzending per dag. Onleesbaar of onwaar bewijs blijft geweigerd.

**Open:** productiebewijs is pas een echte LinkedIn-ID. Oude tekstrijen zijn niet omgezet; de lezers kunnen ze aan. Terugdraaien via beschermde revert.
