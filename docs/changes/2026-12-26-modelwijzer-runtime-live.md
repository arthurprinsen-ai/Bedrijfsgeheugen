# The Modelwijzer works on the live site

**What was wrong:** on the live page no button did anything. The site build dropped the page script, because it lacked the `data-bg-page-runtime` label, and removed the empty elements the script writes its answer to.

**Change:** the script has the label, the output elements are no longer empty in the source, and the explanation text on the white cards is dark enough to read. The build rules are unchanged.

**Proof:** a full local site build, then all 12 goals in Dutch and English at phone width: every goal gives an answer, without page errors.

**Open:**
- The answer on the English page is still in Dutch.
- The same build rule also affects `/ai-scan`, `/monitor`, `/afmaakindex`, `/offerte` and the waiting-list form on `/connect`. They are not changed here.
