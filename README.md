# Suduku

A Sudoku game with a pure TypeScript puzzle engine and a React + Vite frontend.

## Project structure

This is an npm workspaces monorepo:

- [backend/](backend/) — Sudoku game engine (puzzle generation, solving, conflict detection, hints). Pure TypeScript, no framework dependencies.
- [frontend/](frontend/) — React + TypeScript + Vite UI for playing the game.

## Getting started

Install dependencies for all workspaces from the repo root:

```bash
npm install
```

Run the frontend dev server:

```bash
npm run dev --workspace frontend
```

Run tests across all workspaces:

```bash
npm test
```

Build all workspaces:

```bash
npm run build
```

## Workspaces

### backend

Sudoku engine — generation, solving, conflict detection, and hints. See [backend/package.json](backend/package.json) for scripts.

### frontend

React UI built with Vite. See [frontend/README.md](frontend/README.md) for frontend-specific details.
