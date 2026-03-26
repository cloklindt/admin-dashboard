# CLAUDE.md

## What is this?

A standalone admin dashboard with an interactive Skill Graph visualization. Built with React 18, TypeScript 5, Vite 5, TanStack Query, and Recharts.

## Project Structure

```
src/
  main.tsx              React entry point
  App.tsx               Router with 18 lazy-loaded pages
  api.ts                API client (JWT auth, dev bypass)
  types.ts              TypeScript interfaces
  index.css             CSS variables (dark theme)
  components/
    Layout.tsx           Sidebar nav + content shell
  pages/
    SkillGraphPage.tsx   Force-directed skill graph (D3-style)
    CommandCenterPage.tsx Dashboard hub
    ... (16 more pages)
public/
  skill-usage.json      Telemetry data (auto-written by MCP server)
tools/mcp/skill-usage/
  server.js             MCP server for logging skill usage
  package.json
```

## Quick Commands

```bash
npm install
npm run dev            # Dev server → http://localhost:5175
npm run build          # tsc + vite build
npm run typecheck      # tsc --noEmit
```

## Design Rules

- CSS variables only — no hardcoded colors
- Dark mode default
- Strict TypeScript
- All pages lazy-loaded
- API calls go through `src/api.ts`

## Tech Details

- Dev server proxies `/api` → `http://localhost:8000`
- JWT token stored in localStorage under `admin_token`
- Dev bypass: `X-User-Id: 1` header when no token set
