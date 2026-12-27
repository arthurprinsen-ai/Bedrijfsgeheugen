# An assignment is only required for experiment-driven actions

Obligation: `powerhouse|evidence-health|assignment-demanded-outside-experiments|20261227-v1`

## What was wrong

The evidence health reported 2,038 executed actions without assignment. 1,987 are internal research, 50 are contact outside an experiment. The contract asks for an assignment only when an action is experiment-driven. One real gap was hidden between them.

## What changes

An action counts as experiment-driven when its own evidence says so, when an assignment names it, or when it is outbound contact with a subject during that subject's experiment window. The last case also catches contact with a holdout subject.

- Experiment-driven without assignment link: still `missing_assignment`.
- Other actions: `not_experiment_driven`, with its own count in the health view.
- A win without revenue is now also reported outside experiments. It was masked before.

No row is written and no status table changes. Grants stay the same.

## The one real gap stays open

An experiment assignment of 2 October names an email that ran on 4 October, but the link was never stored. The email was created before the assignment, so both link functions refuse it, correctly. It is not repaired afterwards, so the health state stays `lineage_incomplete`.

Rollback: protected revert with a new migration that restores the previous view.
