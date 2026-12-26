# SysForge — Interactive System Design Academy & Living Architecture Simulator

Learn system design from scratch through interactive graph building, live traffic & chaos simulation, carry-forward 5-epoch system evolution, and counterfactual **"Why? & Better Choices"** analysis.

## Features

- **8-Module Guided Academy**: Step-by-step plain-English lessons with real-world analogies, **What You Gain vs. What You Sacrifice** trade-offs, 32 engineering-dilemma quizzes, and 8 hands-on graph labs.
- **Interactive Graph Workbench**: 24 configurable infrastructure components (`Client`, `DNS`, `CDN`, `Load Balancer`, `API Gateway`, `Rate Limiter`, `App Server`, `Redis Cache`, `SQL/NoSQL/Sharded DB`, `Message Queue`, `Circuit Breaker`, `Multi-Region`, etc.) with 10 traffic & chaos scenarios.
- **My System (5-Epoch Carry-Forward Mode)**: Design a preset or custom system and evolve the exact same architecture from 500 DAU to 50M DAU, logging every choice in an exportable **Decision Ledger**.
- **Consequence & Counterfactual Analyzer**: Explains *why* bottlenecks or data loss happened and lets you test 1-click counterfactual improvements with exact before/after metric deltas.
- **Playground, Blueprints, Glossary & Napkin Math**: 1-click playground experiments, 10 classic system blueprints, a 24-term plain-English glossary, and an interactive capacity estimator.

## Tech Stack

- React 19 + TypeScript + Vite
- `@xyflow/react` (interactive node/edge canvas)
- `zustand` (persisted state)
- `lucide-react`
- `vitest`

## Getting Started

```bash
npm install
npm run dev
```

## Scripts

- `npm run dev` — Start the local Vite dev server
- `npm test` — Run the Vitest suite (`vitest run`)
- `npm run build` — Type-check (`tsc -b`) and build production assets
