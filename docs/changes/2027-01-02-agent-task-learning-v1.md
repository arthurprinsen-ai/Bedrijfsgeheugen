# Agent tasks leave a lesson, handoffs keep their context

- A transition of an `AGENT_TASK` now merges evidence instead of replacing it.
- `READY` needs `lesson` and `lesson_ref`. `powerhouse_agent_lessons_v1` shows what finished, cancelled and returned tasks taught.
- A task sent back by the checker needs a reason and a next action. The rejected proof moves to `returns` and cannot be used again.

All earlier requirements stay. Other obligation types are unaffected.

## Weekly check of the compliance dates

When the same dates are found, the published wording stays and only the check date and source baseline change. Other dates or wording are marked `REVIEW_REQUIRED`. The writer now delivers the closure set, starts the required checks on its exact head and releases its own older candidates. It still never merges.
