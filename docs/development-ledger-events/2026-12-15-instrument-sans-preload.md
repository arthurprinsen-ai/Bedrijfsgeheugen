# Body font preload

Three CI runs on 15 December 2026 failed the tablet layout-shift gate on a different untouched blog route each time, with the self-hosted body font still loading at first layout. The generator now adds a same-origin preload for that font. Gates and thresholds are unchanged.
