# Headline width no longer follows the loaded font

`.inhoud-kop h1` used `max-width:18ch`; it is now `11.7em`, about the same width with Fraunces.

Measured locally with 145 headlines, Fraunces against the Times fallback: headlines changing height on the font swap went from 36 to 8 at 768 px, 33 to 5 at 1024 px and 28 to 8 at 1440 px. At 390 px nothing changed (9), because the viewport already limits the width. The remaining ones still wrap differently.
