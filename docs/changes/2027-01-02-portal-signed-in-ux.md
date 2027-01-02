# 2027-01-02 Signed-in portal is readable and the UX norm runs daily

Found by testing the signed-in portal with a synthetic customer; the demo did not show these faults.

- **Next step card:** heading and text were dark on a dark card. They are readable now.
- **Bottom menu:** the Winstnavigator button covered "Resultaat" and "Meer". It now sits in the page.
- **Account menu:** every customer saw the owner's name and initials. They now see their own.
- **Overview:** the customer's own next step comes first, the general entry after it.
- **Detail pages:** the intro block is one line you can open. Sources come after the content for screen readers too.
- **Daily check:** the existing daily run now checks every page against the norm and writes a receipt. The earlier agent binding was text that no run executed.
- **Entrepreneur test:** the script is ready in `docs/brain/portaal-ondernemerstest.md`.

Not proven: real customer data, VoiceOver and TalkBack, entrepreneurs, and the first scheduled daily run.
