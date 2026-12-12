# Audit queue: five retired widgets leave it

_Created 2026-12-11 · Updated 2026-12-12_

**Result:** five of the seven widgets pending in [widgets/audit-queue.json](../../widgets/audit-queue.json) had already
been retired. Each moves to `audited`, naming the document that records its retirement. The queue's check now refuses
a retired widget left pending. Found by the [audit of audits](audit_of_audits-2026-12-11.md).

## What was found

The queue's check, [scripts/validate-audit-queue.mjs](../../scripts/validate-audit-queue.mjs), asked only that a
pending widget be registered. A retired widget stays registered, because its releases do, so all five passed.

| Widget | Retired | Recorded in |
| --- | --- | --- |
| `facility_audit` | 2026-11-11, with Old Naledi | [old-naledi-audit.md](old-naledi-audit.md) |
| `facilities` | 2026-11-11, with Old Naledi | [old-naledi-audit.md](old-naledi-audit.md) |
| `comparison_map` | 2026-11-20 | [comparison-map-retired.md](comparison-map-retired.md) |
| `alert` | 0.12.0, committed 2026-10-26 (b3147dbf) | Here, from CHANGELOG 0.12.0 and [experiment 140](../experiments/140-provenance-as-a-port.md) |
| `slr_threshold_comparison` | 0.70.0, 2026-11-09 | Here, from CHANGELOG 0.70.0 and [experiment 197](../experiments/197-the-sea-level-widgets-retire.md) |

## The two with no retirement document

**`alert`, the heat alert.** CHANGELOG 0.12.0 retired it into the rule application. It had two parameters, no inputs,
and a port type whose only consumer had already been retired. The condition is now declared on the Apply ruleset step,
beside the ruleset's threshold. Experiment 140 dates the decision to 2026-10-25.

**`slr_threshold_comparison`, Compare level to elevation.** CHANGELOG 0.70.0 retired it with Assign projection site.
It is now the published ruleset *Compare a projected rise with an elevation* 1.0.0, run by Apply ruleset. A workflow
holding it is refused by name. Experiment 197 records the work.

Both retirements came before retirements were recorded as audits. They are recorded here so the queue can point at an
audit.

## What changed

- The five entries moved from `pending` to `audited`. The pending count falls from 7 to 2, and the ceiling from 7
  to 2. The ceiling may be lowered freely.
- The check refuses a pending entry whose widget is retired in
  [widgets/classification.json](../../widgets/classification.json). tests/audit-queue.test.mjs failed before the
  change.

## What this does not establish

- That the two widgets still pending, `isochrone` and `snap_to_network`, are ready to leave the queue. The audit of
  audits found `isochrone`'s two defects fixed, and its closing audit and lab check are not done. `snap_to_network`
  no longer labels moved points as input points (0.3.1). Step 3 of its retirement, in
  [widget_audit.md](widget_audit.md), is still open. *Done 2026-12-12: the point is no longer moved (0.4.0).*
