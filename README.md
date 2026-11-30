# Conversation Engine

A conversation design studio for social RPG-style simulations. Authors configure **definition libraries**, **interactions**, **dialogue**, and **relationships**, then play turns in **Simulation** or stress-test in **Balance**.

## Runtime (schema v17)

The simulation loop follows a modular social engine under `src/simulation/`:

1. **Social context** — character, emotion, relationship state  
2. **Interaction selection** — eligibility + suitability scoring  
3. **Execution** — delivery score, outcome tier, dialogue (template or LLM)  
4. **Reaction** — recipient disposition from relationship, mood, memory  
5. **Outcome** — apply interaction effects  
6. **State update** — characters, relationships, memories, session  
7. **Turn order** — next speaker or end conversation  

Use `createSimulationRuntime(project)` as the public API (Simulation, Balance, and embedders).

Removed authoring surfaces: Conversation Rules, Reaction profiles, Narrative flags, Logic tree (replaced by action-level eligibility, effects, and `memoryCapture` on interactions).

Projects below schema **17** are replaced with a fresh starter project on load (hard break from the legacy availability/delivery/reception pipeline).

## Stack

- React + Vite + TypeScript  
- Zustand + Dexie (local project storage)  
- Modular simulation in `src/simulation/`  

## Commands

```bash
npm install
npm run dev
npm test
```