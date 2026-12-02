# Extending dialogue acts

Dialogue acts (`project.dialogueActs`) are **planner intents**: internal choices the conversation engine makes each turn. Authors define taxonomy, weights, and effects; simulation does not show act names to players (except via Manual Action override).

## Add a new intent without engine changes

1. **Create an act** on the Dialogue acts page (or append to project JSON):
   - `intent`: stable slug, e.g. `tease`, `console`, `brag`
   - `baseWeight`: planner prior (higher = more likely when eligible)
   - `eligibility`: optional condition tree
   - `effects`: relationship / emotion deltas by outcome tier
2. **Author lines** on the Dialogue library page with matching `dialogueActId` and `intent`.
3. **Tag lines** with `topics`, `tones`, and optional `respondsToIntent` when the act is reactive.

The planner (`planTurn`) scores all enabled acts; retrieval filters lines by act id and intent slug. No TypeScript changes are required for a new slug unless you want first-class enum documentation.

## Manual Action (simulation)

In Simulation, use **Manual Action** to set `forceDialogueActId` for the player's next turn only (see `PlanTurnOptions` in `src/planner/planTurn.ts`).

## Deprecations

- v17 **actions** and **dialogue templates** are replaced by `dialogueActs` and `dialogueLines`.
- Branch-tree reply authoring is removed; continuity comes from planner + `respondsToIntent` + session narrative.