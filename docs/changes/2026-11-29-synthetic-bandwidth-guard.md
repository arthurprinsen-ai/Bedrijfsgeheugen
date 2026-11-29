# Eigen tests verbruikten het hostingtegoed (29 november 2026)

- Gemeten (Netlify observability, 7 dagen): tooling circa 24,5 GB, browsers 3,7 GB; `hero-shanghai-v2.mp4` 15,3 GB.
- Gevolg: tegoed op, site van 17:31 tot uiterlijk 17:56 UTC offline.
- Wijziging: `tools/ci/serve-heavy-media-locally.mjs` in de browsercontroles; compressie in de k6-probe.
- Niet veranderd: fonts, afbeeldingen, testdekking en drempels. De homepage voor bezoekers is ongewijzigd.
- Nog niet bewezen: de werkelijke daling.
