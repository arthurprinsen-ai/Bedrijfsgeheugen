# Portal: browser checks run before the merge

- **What:** the required portal lane now serves the changed version and runs every portal browser spec on it.
- **Why:** on 2 January 2027 these specs ran only after the merge. A folded row that ignored the first tap was live for about an hour.
- **Daily check:** also verifies that a phone signal shows a count only, that nothing waiting sends nothing, that sending uses the existing heartbeat and that read aloud stays on the device.
- **Agents and skills:** the lessons of today are tasks of `agent-website-ux` and `agent-code-quality`, a ten-step checklist in `portal-living-interface`, and five rows in `docs/brain/groen-draaiboek.md`.
- **Not covered:** the visual baseline still compares after the merge. A real phone stays a manual test.
