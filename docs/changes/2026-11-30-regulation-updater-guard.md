# Regulation updater: model values are guarded

The first live OpenAI run (candidate PR #6274, closed) returned unsourced statistics and citation links.
The script now keeps the published statistics and fine amounts, strips citations, and rejects an answer
that still holds a link or drops a future deadline. A person or agent still reviews every candidate.
