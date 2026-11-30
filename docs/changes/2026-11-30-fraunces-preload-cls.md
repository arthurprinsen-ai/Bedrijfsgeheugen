# Preload the Fraunces headline font

Pages that load `rituals-belevenis.css` now preload the Fraunces latin font, added once by `tools/site-shell/lettertype-terugval.mjs`. A later build step makes the href absolute, matching the stylesheet link. `font-display: swap` is unchanged.

Why: the brand shell readback reports layout shift above 0.1 on four phone pages. The effect has to be confirmed by that readback after deploy.
