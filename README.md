# Conversation Engine

A conversation design studio for social RPG-style simulations. Authors configure **definition libraries**, **dialogue acts**, **dialogue lines**, and **relationships**, then run autonomous multi-turn chats in **Simulation** or batch in **Balance**.

## Runtime (schema v18)

The simulation loop is planner-driven under `src/simulation/`:

1. **Context** — `buildContext`: characters, emotions, relationships, session narrative  
2. **Planner** — `planTurn`: choose `dialogueActId`, topic, tone (`forceDialogueActId` in debug UI)  
3. **Retrieval** — `retrieveDialogueLine`: metadata scoring over `dialogueLines`  
4. **Validation** — `validateLine`: repetition and gates  
5. **Execution** — delivery score and outcome tier  
6. **Reaction** — listener disposition from line intent / tone / topics  
7. **Outcome + memory** — effects and optional capture  
8. **State** — apply turn; alternate speakers until an `endsConversation` act or cap  

Public API: `createSimulationRuntime(project)` with `performPlannedTurn` / `stepConversation`.

| Module | Path |
|--------|------|
| Planner | `src/planner/` |
| Retrieval | `src/dialogue/retrieve.ts` |
| Acts DB | `src/simulation/acts/` |
| Reaction | `src/simulation/reaction/` |
| Memory | `src/simulation/memory/` |
| Persistence | `src/persistence/` (starter v18: 200+ lines) |

Authoring: **Dialogue acts** = taxonomy only (no action grid in play). **Dialogue** = line library. Legacy branch-tree authoring is removed.

**Presets**: **Library for V3** (full arts-center cast, 300+ lines, planner acts) and a smaller **Starter** demo.

Projects below schema **18** are replaced with the v18 starter on load.

Docs: [`docs/dialogue-line-format.md`](docs/dialogue-line-format.md), [`docs/extending-acts.md`](docs/extending-acts.md).

## Stack

- React + Vite + TypeScript  
- Zustand + Dexie (local project storage)  

## Commands

```bash
npm install
npm run dev
npm test
npm run build
```