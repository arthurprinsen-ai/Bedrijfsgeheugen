# Regulation updater moved to OpenAI

The weekly update of `data/regelgeving.json` had failed for weeks, so the check date shown on the site stayed at 19 September. It still used Anthropic, against the owner directive that all AI inference runs through OpenAI. It now uses the OpenAI Responses API (`gpt-5-mini`) with required web search. It still opens only a candidate pull request that needs evidence review.

The script is now `tools/regulatory-interpretation-update.py`: the old path was not classified by any delivery lane, so any change to it was refused.
