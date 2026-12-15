# Bounded continuation in the existing agents

The original recovery under [#4900](https://github.com/arthurprinsen-ai/Bedrijfsgeheugen/issues/4900) must advance from its last proven checkpoint. The existing continuity policy already limits workflow observation to one snapshot, one failure drilldown, three status reads and thirty seconds per cycle. Repeating preparation or reviewing successful sibling jobs does not advance that recovery.

This change refines the existing fourth shared task and the existing continuity skill section. All fourteen specialists keep the same four original obligations, owners, capabilities and writer gates. The canonical policy now states how to preserve a completed phase while another original goal remains open, select one next action with expected evidence, reuse an active exact-head run, and follow one unchanged original owner handoff until its authentic ACK or resume condition.

The phase evidence records the original task, obligation/fingerprint, source revision, exact SHA, run identity and next safe action. A relevant source or SHA change, new relevant failure or missing applicable required gate permits rechecking that phase. A different open goal does not erase its completed evidence. Provider consent and every protected delivery, security and outcome gate remain mandatory.

Validation reuses `tests/brain-bounded-workflow-observation-v1.test.mjs` and `tests/brain-instagram-universal-agent-original-owner-closed-loop-20261117.test.mjs`. Review the completed-phase, active-run and unchanged-blocker traces separately from execution proof. The planner is unchanged and no runtime caller, agent, scheduler, queue or writer is added.

## Release and proof

This record describes a candidate until protected exact-head gates, merge and applicable native readback succeed. Because the agent registry source changes, use the existing protected runtime delivery classification and production agent-registry identity check. Saved instructions, CI, merge, deployed source, named consumer ACK and business outcome are separate evidence. A task descriptor does not establish that an agent loaded or followed it; the original ONE BRAIN/Heartbeat owner must observe that on an actual run. Keep unrelated original obligations open until their own required proof exists.
