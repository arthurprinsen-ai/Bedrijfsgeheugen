# Bronversie volgt de inhoud — 27 december 2026

Parent #4198. Fingerprint `powerhouse|innovation|source-revision-is-row-touch-not-content|20261227-v1`.

**Gemeten:** de dagelijkse zelfverbeterrun (52074197616) stopte op drie stappen: `PRIOR_REVIEW_CONFLICT`, `ORIGINAL_PRE_REVIEW_NOT_SOURCE_BOUND` en `ORIGINAL_14_QUALITY_RECONCILIATION_FAILED`.

**Oorzaak:** de bronversie van een kandidaat was het tijdstip van de laatste wijziging van de rij. Sinds de nachtelijke schrijver weer werkt (26 december) schoof die versie op bij 12 van de 15 kandidaten. De beoordeelde inhoud was bij alle 12 gelijk gebleven.

**Wat verandert:**
1. Een nieuwe bronversie ontstaat alleen als actie, terugdraaiplan, veiligheidsklasse of eigenaar wijzigt.
2. Eenmalig krijgen de 12 kandidaten hun beoordeelde versie terug. Dat gebeurt alleen bij een inhoud waarvan de vingerafdruk vooraf is nagerekend.

**Ongewijzigd:** alle controles op beoordelingen en besluiten. Gewijzigde inhoud blokkeert nog steeds. Er komt geen goedkeuring, uitvoering of resultaat bij.

**Bewijs vooraf:** simulatie op productiedata: 15 van 15 kandidaten passeren de drie controles, met 0 nieuwe schrijfacties. Herhaling op PostgreSQL 16: gelijke inhoud hersteld, gewijzigde inhoud onaangeroerd.

**Open:** een echte dagrun na de uitrol. Andere rode ketens worden hier niet mee opgelost.

**Terugdraaien:** de vervangen versie staat in `evidence.source_revision_repair.replaced_revision`.
