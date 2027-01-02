# Unit economics reads finished actions and recorded costs

`powerhouse_unit_economics_v1` was always empty. It selected actions with status `executed`, which the database does not allow; finished actions are `done`. It also looked for costs outside `powerhouse_action_economics`.

The view now lists finished actions per channel. Unknown cost stays empty instead of 0, `partial` marks channels where only some actions have a cost, and the ratio appears only when every action has one.

None of the 2,204 economics rows holds a provider or external cost yet, so the channels appear with state `insufficient_evidence`. The cfo handoff stays `EMPTY` until a real cost is recorded.

**Not changed:** no cost is filled in, no scheduler, provider call or action changes.

**Open:** production readback and then the migration lock row.
