# Admin Dashboard

Dark-themed admin panel built with React 18, TypeScript, Vite 5, TanStack Query, and Recharts. Features an interactive **Skill Graph** — a force-directed visualization of AI skills, agents, and rules.

## Stack

| Layer | Technology |
|-------|-----------|
| UI | React 18, TypeScript 5 |
| Build | Vite 5 |
| State | TanStack Query 5 |
| Charts | Recharts 3 |
| Routing | React Router 7 |
| Design | CSS variables, dark mode default |

## Quick Start

```bash
npm install
npm run dev          # → http://localhost:5175
```

The dev server proxies `/api` to `http://localhost:8000`. Configure your backend API separately.

## Pages

| Category | Pages |
|----------|-------|
| Customers & Growth | Company CRM, Tester Links, Feature Flags, Experimentation |
| Product Intelligence | Feedback, Feedback Triage, Nav Analytics, Metric Snapshots |
| Security & Compliance | Security & SOC2, Audit Log, Risk Framework |
| AI & Automation | Autonomy Control, **Skill Graph** |
| Infrastructure | Event Stream, Webhooks |

## Skill Graph

The Skill Graph (`src/pages/SkillGraphPage.tsx`) is an interactive D3-style force-directed visualization showing how AI commands, agents, and rules connect. Nodes are colored by type (indigo = commands, green = agents, amber = rules), sized by connectivity, and display usage heat rings from telemetry data.

Two view modes: **Network** (force simulation with drag) and **Layered** (horizontal bands by type).

### Skill Usage MCP Server

The `tools/mcp/skill-usage/` directory contains an MCP server that tracks skill usage:

- **`log_skill_usage`** — Records which skills/agents/rules were used for a task
- **`get_skill_usage`** — Retrieves usage statistics

Data is written to `public/skill-usage.json`, which the Skill Graph page fetches on load.

To use with Claude Code, the `.mcp.json` at the repo root registers the server.

## Build & Deploy

```bash
npm run build        # TypeScript check + Vite build → dist/
npm run typecheck    # TypeScript only
```

Docker deployment uses nginx to serve the SPA and proxy `/api` to a configurable backend:

```bash
docker build -t admin-dashboard .
docker run -e API_BASE_URL=https://your-api.example.com -p 80:80 admin-dashboard
```

### Skill Graph keyboard regression check

With the local development or preview server running and Playwright CLI installed, use a fresh browser session:

```bash
playwright-cli -s=skill-graph-check open http://127.0.0.1:5175/login
playwright-cli -s=skill-graph-check run-code --filename=tools/tests/skill-graph-keyboard.js
playwright-cli -s=skill-graph-check close
```

The check supplies isolated synthetic auth and usage fixtures, aborts backend API requests, and exercises Tab, Enter, Space, pointer selection and drag in the browser. Use the actual local port if different.

## Architecture

- **Zero external backend coupling** — all API communication via `src/api.ts`
- **JWT authentication** — token stored in localStorage, auto-redirects to login on expiry
- **CSS variables only** — no hardcoded colors, theme customizable via `:root`
- **Lazy-loaded pages** — each page is code-split for fast initial load

### Skill Graph mobile regression check

With the local development server running:

```bash
playwright-cli -s=skill-graph-mobile open http://127.0.0.1:5175/login --browser=chrome --mobile
playwright-cli -s=skill-graph-mobile run-code --filename=tools/tests/skill-graph-mobile.js
playwright-cli -s=skill-graph-mobile close
```

### Private hosted dashboard

`npm run build:hosted` creates the full SPA plus the `/graph/` catalog entry from
`SkillGraphPage`. This build deliberately omits the public directory and therefore
all skill-usage telemetry. The catalog reads the static repository graph and does
not require an admin API session. `/skill-graph` and all other original admin
routes still use the existing JWT login gate.

Deploy this build only to the Vercel project with **Vercel Authentication / All
Deployments** enabled. Verify protection before uploading the contents of `dist/`
and the routing configuration in `tools/hosted-vercel.json` as `vercel.json` at
the deployment root. The same-origin `/api` backend is not configured by this
static build; connect the real backend separately before using admin operations.

To check the hosted build locally, use `npm run preview` after building, then run
the touch-enabled hosted catalog check in a fresh browser session:

```bash
playwright-cli -s=hosted-graph open http://127.0.0.1:4173/graph/ --browser=chrome --mobile
playwright-cli -s=hosted-graph run-code --filename=tools/tests/skill-graph-hosted.js
playwright-cli -s=hosted-graph close
```
