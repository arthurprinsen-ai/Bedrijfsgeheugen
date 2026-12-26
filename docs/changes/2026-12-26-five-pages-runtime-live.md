# Five interactive pages work on the live site

**What was wrong:** the site build dropped the scripts of `/ai-scan`, `/connect`, `/monitor`, `/afmaakindex` and `/offerte`. Buttons, questions and the waiting-list form did nothing.

**Change:**
- The scripts are labelled so the build keeps them, and their output elements stay.
- `/connect`: the form can reach its script again. The second form service (FormSubmit) is removed, because the privacy statement names only Web3Forms. If sending fails, the visitor gets a ready-made e-mail link. The text no longer promises an inbox message.
- `/ai-scan`: unchanged example tasks cannot be sent to the benchmark, a contribution can be sent once, and the English page sends values the receiver accepts.
- `/monitor`: no "null inzendingen" when the number of participants is unknown.

**Data that comes in again:** waiting-list details through Web3Forms, monitor answers through `/api/monitor`, and three anonymous values from the AI scan.

**Not proven:** a real delivery. All submissions were simulated, so no test data was created.

**Open:** results on the English pages are still in Dutch. The offer on `/offerte` was valid until 17 September 2026.
