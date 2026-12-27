# Verborgen video niet meer downloaden — 27 december 2026

Parent #4198. Fingerprint `website|performance|hidden-hero-video-downloaded-on-mobile|20261227-v1`.

**Gemeten:** run 52135092815 had nog twee bevindingen, beide een afgebroken video op /due-diligence.

**Oorzaak:** op kleine schermen verbergt de stijl de video op subpagina's. De lader haalde hem toch op: 2,9 MB per bezoek.

**Wat verandert:** de lader slaat een video over die niet in beeld komt. Zichtbare video's werken als voorheen.

**Hypothese:** de kwaliteitscontrole slaagt en mobiele subpagina's laden 2,9 MB minder. Hoofdmetriek: videoverzoeken op /due-diligence bij 390 pixels, van 1 naar 0. Reviewdatum: 28 december 2026.
