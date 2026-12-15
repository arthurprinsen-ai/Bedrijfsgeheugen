# Body font preload

Pages that use the self-hosted fonts now preload the body font Instrument Sans from their own origin, next to the existing Fraunces preload. The body text no longer swaps after first layout, which removes the intermittent tablet layout-shift failures on blog pages. The build adds the preload, the source pages are untouched. Roll back through a protected revert. The change does not declare growth impact.
