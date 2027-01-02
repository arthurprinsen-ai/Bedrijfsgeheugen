# Portal: read aloud, and page changes that VoiceOver and TalkBack announce

- **What:** a "Lees voor" button on every page with pause, stop and speed; a title, focus and inert background on each page change; a skip link; VoiceOver and TalkBack instructions under Help.
- **Why:** a page change was silent for screen reader users. VoiceOver and TalkBack are part of the phone, so a website can support them but not contain them.
- **Privacy:** only a Dutch voice with `localService === true` is used. Without one the portal says so and stays silent. The existing voice signal reader now follows the same rule.
- **Pause:** Android can treat `speechSynthesis.pause()` as a stop, so pausing cancels and resuming repeats the current part.
- **Open:** a test with VoiceOver and TalkBack on a real phone.
