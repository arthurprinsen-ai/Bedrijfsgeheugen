# Company post: choose a fitting topic

On 29 December the company post was refused as a repeat of the day before. The replacement topic was a newspaper letter about bicycle lights. That advice carries `no_auto_publish: true`, but the orchestrator never read the flag. No text was written, because the AI provider had no credits.

Change:

1. Advice with `no_auto_publish: true` is not eligible for the company page.
2. A replacement skips every topic that was refused earlier that day, not only the last one.

Not changed: the repeat check, the editorial review and the publish right. Open: the AI provider needs credits before a new text can be written.
