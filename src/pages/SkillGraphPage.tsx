import { useEffect, useRef, useState, useCallback } from 'react'

/* ────────────────────────────────────────────────────────────────────
 * Skill Graph data
 * ──────────────────────────────────────────────────────────────────── */

type NodeType = 'command' | 'agent' | 'rule'
type EdgeType = 'dispatch' | 'review' | 'chain'

interface SkillNode {
  id: string
  type: NodeType
  label: string
  title: string
  summary: string
  details: string[]
  path: string
  x: number; y: number
  vx: number; vy: number
  fx?: number | null; fy?: number | null
  r: number
}

interface SkillEdge {
  source: string
  target: string
  type: EdgeType
  label: string
}

type ViewMode = 'network' | 'layered'

interface UsageEntry {
  count: number
  lastUsed: string
}

interface UsageEvent {
  timestamp: string
  items: string[]
  types: string[]
  task: string
}

interface UsageData {
  lastUpdated: string
  usage: Record<string, UsageEntry>
  recentEvents: UsageEvent[]
}

const TYPE_COLOR: Record<NodeType, string> = {
  command: '#6366f1',
  agent:   '#22c55e',
  rule:    '#f59e0b',
}

const TYPE_LABEL: Record<NodeType, string> = {
  command: 'Command',
  agent:   'Agent',
  rule:    'Rule',
}

const TYPE_EXPLAIN: Record<NodeType, string> = {
  command: 'A command you invoke with a slash — it runs a multi-step workflow automatically.',
  agent:   'A specialist AI role that can be dispatched for a specific domain of work.',
  rule:    'An always-active guideline that shapes how all skills and agents behave.',
}

const EDGE_COLOR: Record<EdgeType, string> = {
  dispatch: '#6366f1',
  review:   '#22c55e',
  chain:    '#f59e0b',
}

type RawNode = Omit<SkillNode, 'x' | 'y' | 'vx' | 'vy' | 'r'>

const rawNodes: RawNode[] = [
  // ── Commands ──
  { id: 'ship', type: 'command', label: '/ship', path: '.claude/commands/ship.md',
    title: 'Ship to Production',
    summary: 'Takes your code changes all the way from commit to merged PR in one step. Handles branching, PR creation, merge, and cleanup.',
    details: ['Commits staged changes with a clear message', 'Creates a feature branch and pushes to GitHub', 'Opens a Pull Request with summary and test plan', 'Squash-merges to main and cleans up branches', 'Runs /cleanup-merged at the end'] },
  { id: 'wave-implement', type: 'command', label: '/wave-implement', path: '.claude/commands/wave-implement.md',
    title: 'Implement a Roadmap Wave',
    summary: 'End-to-end implementation of a product roadmap wave — from reading the spec through coding, testing, and shipping.',
    details: ['Loads relevant knowledge patterns and domain glossary', 'Reads the roadmap to understand deliverables', 'Plans architecture and gets approval', 'Implements backend + frontend with tests', 'Updates roadmap status and runs quality gate', 'Offers coverage expansion via /test-expand'] },
  { id: 'generate-prp', type: 'command', label: '/generate-prp', path: '.claude/commands/generate-prp.md',
    title: 'Generate Implementation Proposal',
    summary: 'Creates a structured "Prompt-Ready Proposal" before writing any code — like an architect\'s blueprint for a feature.',
    details: ['Analyzes the feature request and existing codebase', 'Identifies affected files and dependencies', 'Proposes architecture and implementation approach', 'Saves the PRP document for review and execution'] },
  { id: 'execute-prp', type: 'command', label: '/execute-prp', path: '.claude/commands/execute-prp.md',
    title: 'Execute an Implementation Proposal',
    summary: 'Takes an existing PRP document and implements it — turning the blueprint into working code.',
    details: ['Loads the PRP file and validates its structure', 'Plans execution order based on dependencies', 'Implements each deliverable with tests', 'Validates against acceptance criteria', 'Ships the completed feature'] },
  { id: 'research', type: 'command', label: '/research', path: '.claude/commands/research.md',
    title: 'Research a Topic',
    summary: 'Deep-dives into any topic — domain knowledge, technical options, competitive landscape — and produces a structured brief with sources.',
    details: ['Scopes the research question and identifies type (domain, technical, competitive, regulatory)', 'Searches the web and analyzes multiple sources', 'Synthesizes findings into a structured brief', 'Persists useful knowledge to memory for future use'] },
  { id: 'deploy-check', type: 'command', label: '/deploy-check', path: '.claude/commands/deploy-check.md',
    title: 'Check Deployment Health',
    summary: 'Quick health check of the entire CI/CD pipeline — are builds passing? Is staging in sync with production?',
    details: ['Shows current git status and recent commits', 'Lists last 5 CI runs with pass/fail status', 'Checks recent deployments to staging/production', 'Lists open PRs and their CI status', 'Flags any drift between environments'] },
  { id: 'qa-audit', type: 'command', label: '/qa-audit', path: '.claude/commands/qa-audit.md',
    title: 'Full Platform QA Audit',
    summary: 'Comprehensive quality audit of the entire platform — accessibility, DOM health, and UX review of every page.',
    details: ['Runs automated browser tests via Playwright', 'Checks accessibility with axe-core', 'Tests click-through navigation on all pages', 'Produces a detailed report with findings per page'] },
  { id: 'qa-pr', type: 'command', label: '/qa-pr', path: '.claude/commands/qa-pr.md',
    title: 'PR-Scoped QA Test',
    summary: 'Targeted quality check that only tests pages affected by the current pull request — faster than a full audit.',
    details: ['Maps changed files to affected routes', 'Runs automated QA only on those pages', 'Checks for visual regressions and broken interactions', 'Reports findings scoped to the PR changes'] },
  { id: 'cleanup-merged', type: 'command', label: '/cleanup-merged', path: '.claude/commands/cleanup-merged.md',
    title: 'Clean Up Merged Branches',
    summary: 'Housekeeping — removes branches that have been merged for 24+ hours, cleans up worktrees and remote tracking.',
    details: ['Finds local branches merged into main older than 24h', 'Removes orphan worktree directories', 'Deletes stale local and remote branches', 'Requires confirmation before any deletion'] },
  { id: 'level-up', type: 'command', label: '/level-up', path: '.claude/commands/level-up.md',
    title: 'Assess Claude Code Level',
    summary: 'Evaluates how effectively Claude Code is being used (Level 0-10) and provides a personalized roadmap to the next level.',
    details: ['Assesses current usage patterns and skill repertoire', 'Maps to a 0-10 maturity scale', 'Recommends specific skills and patterns to adopt', 'Tracks progression over time'] },
  { id: '21st-sdk', type: 'command', label: '/21st-sdk', path: '.claude/commands/21st-sdk.md',
    title: '21st SDK Integration',
    summary: 'Handles any interaction with @21st-sdk packages — setup, implementation, and troubleshooting.',
    details: ['Auto-triggers when tasks mention 21st SDK', 'Manages package setup and configuration', 'Assists with component implementation', 'Troubleshoots integration issues'] },
  { id: 'ci-heal', type: 'command', label: '/ci-heal', path: '.claude/commands/ci-heal.md',
    title: 'Self-Healing CI',
    summary: 'When the build pipeline breaks, this automatically diagnoses the problem, creates a fix, and re-runs the pipeline.',
    details: ['Reads failure logs from GitHub Actions', 'Classifies the root cause (lint, type error, test, build, dependency)', 'Assesses risk tier — auto-fixes LOW/MEDIUM, escalates HIGH/CRITICAL', 'Creates a fix PR in an isolated worktree', 'Verifies the fix passes CI before merging', 'Maximum 2 fix attempts, then creates a GitHub issue'] },
  { id: 'dep-update', type: 'command', label: '/dep-update', path: '.claude/commands/dep-update.md',
    title: 'Dependency & Security Updates',
    summary: 'Scans all dependencies for known vulnerabilities, triages them by severity, and creates upgrade PRs with test validation.',
    details: ['Scans Python (pip-audit) and Node.js (npm audit) dependencies', 'Dispatches findings to the CVE triage specialist', 'Creates upgrade PRs for actionable vulnerabilities', 'Validates each upgrade passes the full test suite', 'Routes through review and auto-merge for low-risk patches'] },
  { id: 'monitor', type: 'command', label: '/monitor', path: '.claude/commands/monitor.md',
    title: 'Production Health Monitor',
    summary: 'Checks the health of all deployed services — CI pipeline, deployments, and live endpoints — and flags anomalies.',
    details: ['Checks recent CI runs and deploy workflow status', 'Tests production endpoints for response and latency', 'Detects anomalies by comparing against baseline', 'Routes issues to /ci-heal or incident-response agent', 'Read-only — never modifies production state'] },
  { id: 'doc-sync', type: 'command', label: '/doc-sync', path: '.claude/commands/doc-sync.md',
    title: 'Documentation Sync',
    summary: 'Detects when documentation has drifted from the actual codebase and fixes it. Code is truth — docs follow.',
    details: ['Cross-references docs against code structure and behavior', 'Checks CLAUDE.md, memory patterns, API docs, and roadmaps', 'Categorizes drift as structural, behavioral, or stale', 'Updates documentation to match code reality', 'Never changes code to match docs'] },
  { id: 'schedule', type: 'command', label: '/schedule', path: '.claude/commands/schedule.md',
    title: 'Maintenance Scheduler',
    summary: 'Sets up recurring maintenance tasks — nightly vulnerability scans, weekly doc checks, daily health monitoring.',
    details: ['Default preset: dep-update nightly, doc-sync weekly, deploy-check daily, monitor daily, cleanup-merged every 12h', 'Uses Claude Code CronCreate for session-scoped scheduling', 'Add/remove individual tasks with custom cron expressions', 'All scheduled skills check the kill switch before running'] },
  { id: 'test-expand', type: 'command', label: '/test-expand', path: '.claude/commands/test-expand.md',
    title: 'Expand Test Coverage',
    summary: 'Finds untested code, prioritizes the gaps by risk, and generates targeted tests to fill them.',
    details: ['Measures current coverage with pytest --cov', 'Identifies files and functions below 80% coverage', 'Prioritizes: core logic > API endpoints > ORM > utilities', 'Generates tests following existing patterns and conventions', 'Verifies all new tests pass and coverage improved'] },
  { id: 'migrate', type: 'command', label: '/migrate', path: '.claude/commands/migrate.md',
    title: 'Database Migration',
    summary: 'Generates and validates Alembic database migrations from model changes — with safety checks for destructive operations.',
    details: ['Detects model changes in packages/data/', 'Auto-generates an Alembic migration', 'Reviews for DROP operations, missing org_id, missing indexes', 'Tests both upgrade and downgrade (reversibility)', 'Routes to database-reviewer for validation'] },
  { id: 'relay', type: 'command', label: '/relay', path: '.claude/commands/relay.md',
    title: 'Session Handoff',
    summary: 'Captures what happened this session — work done, files changed, blockers, next steps — so the next conversation picks up with zero context loss.',
    details: ['Reads git activity, branch state, open PRs, and CI status', 'Produces a structured handoff brief with Done/Live/Next/Blockers', 'Saves to docs/status/relay/ for persistence', 'Updates session memory with non-obvious decisions', 'Like shift notes in a hospital — next session reads the brief and continues'] },

  // ── Agents ──
  { id: 'orchestrator', type: 'agent', label: 'orchestrator', path: '.claude/agents/orchestrator.md',
    title: 'Work Orchestrator',
    summary: 'The coordinator — breaks work into tasks, assigns them to specialist agents, and monitors progress. Never writes code itself.',
    details: ['Decomposes large tasks into focused sub-tasks', 'Creates worktrees for parallel agent work', 'Dispatches to backend, frontend, or autonomous agents', 'Routes to specialist reviewers when needed', 'Tracks task status and merges completed work'] },
  { id: 'backend', type: 'agent', label: 'backend', path: '.claude/agents/backend.md',
    title: 'Backend Specialist',
    summary: 'Python expert — handles core business logic, database models, API endpoints, and backend tests.',
    details: ['Core business logic in packages/core/ (frozen dataclasses, pure functions)', 'ORM models in packages/data/ (SQLModel, event sourcing)', 'API endpoints in apps/api/ (FastAPI, versioned under /api/v1)', 'Enforces mypy strict, ruff formatting, domain-driven naming'] },
  { id: 'frontend', type: 'agent', label: 'frontend', path: '.claude/commands/frontend.md',
    title: 'Frontend Specialist',
    summary: 'React/TypeScript expert — builds components, pages, and state management with the Foundation/Asimov design aesthetic.',
    details: ['React 18, TypeScript 5, Vite 5, TanStack Query, Recharts, Tailwind', 'CSS variables only — no hardcoded colors, dark mode default', 'Foundation/Asimov aesthetic — calm, precise, institutional', 'Runs typecheck before declaring work complete'] },
  { id: 'autonomous', type: 'agent', label: 'autonomous', path: '.claude/agents/autonomous.md',
    title: 'Autonomous Worker',
    summary: 'Runs through a task board independently with strict safety boundaries — worktree isolation, no pushes, kill switch.',
    details: ['Reads tasks from docs/autonomous-tasks.md', 'Works only in git worktrees, never the main tree', 'Maximum 2 fix attempts per task, then marks as failed', 'Checks for .autonomous-stop file before each iteration', 'Flags specialist reviewers when DB/auth/UI changes detected'] },
  { id: 'reviewer', type: 'agent', label: 'reviewer', path: '.claude/agents/reviewer.md',
    title: 'Code Reviewer',
    summary: 'General-purpose code reviewer — checks architecture compliance, engineering standards, and design system adherence.',
    details: ['Verifies core business logic stays in packages/core/', 'Checks for proper error handling and frozen dataclasses', 'Validates CSS variables and dark mode compliance', 'Chains to specialist reviewers for DB, security, and UX concerns'] },
  { id: 'database-reviewer', type: 'agent', label: 'db-reviewer', path: '.claude/agents/database-reviewer.md',
    title: 'Database Reviewer',
    summary: 'Specialist that reviews database schema changes, migrations, and query performance — focused on multi-tenant safety.',
    details: ['Every table must have org_id for multi-tenancy', 'Checks for missing indexes on foreign keys and org_id', 'Reviews migration reversibility and data safety', 'Flags N+1 queries and missing pagination', 'Severity levels: CRITICAL (missing org_id) to LOW (naming)'] },
  { id: 'security-reviewer', type: 'agent', label: 'security-reviewer', path: '.claude/agents/security-reviewer.md',
    title: 'Security Reviewer',
    summary: 'Audits code for security vulnerabilities — OWASP Top 10, secrets, injection, authentication, and authorization.',
    details: ['Checks for hardcoded secrets and credential exposure', 'Reviews auth flows (Bearer JWT, SSO)', 'Validates multi-tenant isolation (org_id filtering)', 'Scans for SQL injection, XSS, and command injection', 'Ensures event sourcing immutability is preserved'] },
  { id: 'ux-audit', type: 'agent', label: 'ux-audit', path: '.claude/agents/ux-audit.md',
    title: 'UX/UI Auditor (Full Platform)',
    summary: 'Senior UX designer perspective — audits every page for institutional-grade quality, challenging whether each element earns its space.',
    details: ['Evaluates each page: purpose, information value, structure', 'Identifies context loss, empty states, data without insight', 'Proposes improvements to reach institutional-grade standard', 'Runs automated QA (axe-core, DOM health, click-through)'] },
  { id: 'ux-audit-pr', type: 'agent', label: 'ux-audit-pr', path: '.claude/agents/ux-audit-pr.md',
    title: 'UX/UI Auditor (PR-Scoped)',
    summary: 'Like the full UX auditor, but focused only on pages affected by the current pull request.',
    details: ['Maps changed files to affected routes', 'Expands scope if shared components were modified', 'Runs targeted automated QA on affected pages', 'Reports regressions with per-page critique'] },
  { id: 'incident-response', type: 'agent', label: 'incident-response', path: '.claude/agents/incident-response.md',
    title: 'Incident Responder',
    summary: 'When something breaks in production — correlates with recent changes, classifies severity, and routes to the right fix.',
    details: ['Correlates incidents with recent deploys and merges', 'Classifies severity (SEV1-4) and root cause category', 'SEV1-2 always escalate to humans immediately', 'SEV3-4 can be auto-remediated via /ci-heal', 'Posts to Slack and creates GitHub issues for tracking', 'Documents post-mortems after resolution'] },
  { id: 'merge-policy', type: 'agent', label: 'merge-policy', path: '.claude/agents/merge-policy.md',
    title: 'Auto-Merge Policy Engine',
    summary: 'Decides whether a PR can be auto-merged based on risk tier — docs and tests auto-merge, core logic always needs human approval.',
    details: ['Classifies PR by changed file paths and diff size', 'Docs/tests only + green CI + approved = AUTO-MERGE', 'Frontend non-critical + <300 lines = AUTO with 15min delay', 'Core business logic (packages/core/) = ALWAYS human review', 'Auth/security code and CI/CD workflows = ALWAYS human', 'Logs every decision for audit trail'] },
  { id: 'ci-heal-agent', type: 'agent', label: 'ci-heal-agent', path: '.claude/agents/ci-heal.md',
    title: 'CI Heal Worker',
    summary: 'The specialist agent dispatched by /ci-heal — receives failure context and produces a fix in an isolated worktree.',
    details: ['Receives workflow name, job, step, and log excerpt', 'Diagnoses root cause and assesses risk tier', 'Applies fix in worktree isolation', 'Runs the same check that failed to verify the fix', 'Maximum 500-line diff, maximum 2 attempts'] },
  { id: 'cve-triage', type: 'agent', label: 'cve-triage', path: '.claude/agents/cve-triage.md',
    title: 'CVE Triage Specialist',
    summary: 'Evaluates security vulnerabilities — determines if they\'re actually exploitable in your codebase and recommends the right action.',
    details: ['Assesses each CVE by severity (CVSS), exploitability, and upgrade risk', 'Checks if vulnerable functions are actually imported/called', 'Classifies as: fix-now, fix-scheduled, accept-risk, or investigate', 'Never accepts risk on CRITICAL CVEs or auth/crypto vulnerabilities', 'Core business logic dependencies always get high priority'] },

  // ── Rules ──
  { id: 'strategic-compact', type: 'rule', label: 'strategic-compact', path: '.claude/rules/strategic-compact.md',
    title: 'Strategic Compaction',
    summary: 'Controls when AI conversation context is compressed — ensures critical information is saved before compaction and prevents mid-task context loss.',
    details: ['Compact at logical boundaries (research→planning, planning→implementation)', 'Never compact mid-implementation — losing file paths and partial state is costly', 'Save decisions to memory files before compacting', 'Ensure plans are captured in files, not just conversation'] },
  { id: 'skill-graph-rule', type: 'rule', label: 'skill-graph', path: '.claude/rules/skill-graph.md',
    title: 'Skill Graph Routing',
    summary: 'The master routing table — ensures every task is handled by the most appropriate skill or agent instead of ad-hoc work.',
    details: ['Maps 20+ task signals to the correct skill/agent chain', 'Enforces risk tiers: LOW (auto), MEDIUM (auto + notify), HIGH (human), CRITICAL (never auto)', 'Defines skill composition sequences for complex workflows', 'Requires kill switch check before any autonomous action'] },
  { id: 'usage-reporting', type: 'rule', label: 'usage-reporting', path: '.claude/rules/usage-reporting.md',
    title: 'Usage Reporting',
    summary: 'Requires Claude to report which skills, agents, and rules are being applied at the start of every non-trivial task, and logs usage via the skill-usage MCP server.',
    details: ['Reports applied skills/agents/rules at the start of each non-trivial task', 'Calls log_skill_usage MCP tool to record usage events', 'Data written to apps/admin/public/skill-usage.json automatically', 'Admin Skill Graph page displays usage counts, heat rings, and recent activity'] },
]

const rawEdges: SkillEdge[] = [
  // Existing command chains
  { source: 'ship',           target: 'cleanup-merged', type: 'chain',    label: 'includes' },
  { source: 'generate-prp',   target: 'execute-prp',    type: 'chain',    label: 'feeds' },
  { source: 'research',       target: 'wave-implement',  type: 'dispatch', label: 'informs' },
  { source: 'wave-implement', target: 'deploy-check',    type: 'chain',    label: 'verify' },
  { source: 'wave-implement', target: 'backend',    type: 'dispatch', label: 'uses' },
  { source: 'wave-implement', target: 'frontend',   type: 'dispatch', label: 'uses' },
  { source: 'orchestrator', target: 'backend',           type: 'dispatch', label: 'dispatches' },
  { source: 'orchestrator', target: 'frontend',          type: 'dispatch', label: 'dispatches' },
  { source: 'orchestrator', target: 'autonomous',        type: 'dispatch', label: 'dispatches' },
  { source: 'orchestrator', target: 'database-reviewer', type: 'review',   label: 'routes to' },
  { source: 'orchestrator', target: 'security-reviewer', type: 'review',   label: 'routes to' },
  { source: 'orchestrator', target: 'ux-audit-pr',       type: 'review',   label: 'routes to' },
  { source: 'reviewer', target: 'database-reviewer', type: 'review', label: 'chains to' },
  { source: 'reviewer', target: 'security-reviewer', type: 'review', label: 'chains to' },
  { source: 'reviewer', target: 'ux-audit-pr',       type: 'review', label: 'chains to' },
  { source: 'backend',  target: 'database-reviewer', type: 'review', label: 'flags for' },
  { source: 'backend',  target: 'security-reviewer', type: 'review', label: 'flags for' },
  { source: 'frontend', target: 'ux-audit-pr',       type: 'review', label: 'flags for' },
  { source: 'frontend', target: 'security-reviewer', type: 'review', label: 'flags for' },
  { source: 'qa-audit', target: 'ux-audit',    type: 'dispatch', label: 'invokes' },
  { source: 'qa-pr',    target: 'ux-audit-pr', type: 'dispatch', label: 'invokes' },
  { source: 'execute-prp', target: 'backend',  type: 'dispatch', label: 'may use' },
  { source: 'execute-prp', target: 'frontend', type: 'dispatch', label: 'may use' },
  { source: 'strategic-compact', target: 'orchestrator', type: 'chain', label: 'governs' },
  // Autonomy framework
  { source: 'ci-heal',          target: 'ship',              type: 'chain',    label: 'auto-fix then ship' },
  { source: 'ci-heal',          target: 'ci-heal-agent',     type: 'dispatch', label: 'uses' },
  { source: 'deploy-check',     target: 'incident-response', type: 'chain',    label: 'triggers' },
  { source: 'dep-update',       target: 'cve-triage',        type: 'dispatch', label: 'triages via' },
  { source: 'dep-update',       target: 'reviewer',          type: 'review',   label: 'review update' },
  { source: 'dep-update',       target: 'merge-policy',      type: 'chain',    label: 'auto-merge' },
  { source: 'monitor',          target: 'incident-response', type: 'chain',    label: 'alerts' },
  { source: 'incident-response',target: 'ci-heal',           type: 'dispatch', label: 'remediate' },
  { source: 'wave-implement',   target: 'test-expand',       type: 'chain',    label: 'post-impl' },
  { source: 'schedule',         target: 'dep-update',        type: 'dispatch', label: 'nightly' },
  { source: 'schedule',         target: 'doc-sync',          type: 'dispatch', label: 'weekly' },
  { source: 'schedule',         target: 'deploy-check',      type: 'dispatch', label: 'daily' },
  { source: 'schedule',         target: 'cleanup-merged',    type: 'dispatch', label: '12h' },
  { source: 'schedule',         target: 'monitor',           type: 'dispatch', label: 'daily' },
  { source: 'merge-policy',     target: 'reviewer',          type: 'review',   label: 'gate check' },
  { source: 'migrate',          target: 'database-reviewer', type: 'review',   label: 'validate' },
  { source: 'qa-audit',         target: 'ci-heal',           type: 'chain',    label: 'auto-fix' },
  { source: 'usage-reporting',  target: 'skill-graph-rule',  type: 'chain',    label: 'logs to' },
  // Session handoff
  { source: 'relay',            target: 'monitor',           type: 'chain',    label: 'reads from' },
]

/* ────────────────────────────────────────────────────────────────────
 * Force simulation with cooling
 * ──────────────────────────────────────────────────────────────────── */

function initNodes(width: number, height: number): SkillNode[] {
  const connCount: Record<string, number> = {}
  rawNodes.forEach(n => { connCount[n.id] = 0 })
  rawEdges.forEach(e => { connCount[e.source]++; connCount[e.target]++ })
  const maxConn = Math.max(...Object.values(connCount), 1)
  return rawNodes.map((n, i) => ({
    ...n,
    x: width / 2 + (Math.cos(i * 2.399) * width * 0.3),
    y: height / 2 + (Math.sin(i * 2.399) * height * 0.3),
    vx: 0, vy: 0,
    r: 7 + (connCount[n.id] / maxConn) * 16,
  }))
}

function applyLayeredLayout(nodes: SkillNode[], width: number, height: number) {
  const layerOrder: NodeType[] = ['rule', 'command', 'agent']
  const groups: Record<NodeType, SkillNode[]> = { rule: [], command: [], agent: [] }
  nodes.forEach(n => groups[n.type].push(n))

  const layerCount = layerOrder.length
  const padding = 60

  layerOrder.forEach((type, li) => {
    const group = groups[type]
    const y = padding + ((height - padding * 2) / (layerCount - 1)) * li
    const gap = (width - padding * 2) / (group.length + 1)
    group.forEach((n, ni) => {
      n.x = padding + gap * (ni + 1)
      n.y = y
      n.vx = 0
      n.vy = 0
      n.fx = null
      n.fy = null
    })
  })
}

function simulate(nodes: SkillNode[], edges: SkillEdge[], width: number, height: number, alpha: number) {
  const nodeMap = new Map(nodes.map(n => [n.id, n]))
  const damping = 0.85

  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i], b = nodes[j]
      const dx = b.x - a.x, dy = b.y - a.y
      const dist = Math.sqrt(dx * dx + dy * dy) || 1
      const force = -600 / (dist * dist) * alpha
      const fx = (dx / dist) * force, fy = (dy / dist) * force
      if (a.fx == null) { a.vx -= fx * 0.3; a.vy -= fy * 0.3 }
      if (b.fx == null) { b.vx += fx * 0.3; b.vy += fy * 0.3 }
    }
  }

  for (const edge of edges) {
    const a = nodeMap.get(edge.source), b = nodeMap.get(edge.target)
    if (!a || !b) continue
    const dx = b.x - a.x, dy = b.y - a.y
    const dist = Math.sqrt(dx * dx + dy * dy) || 1
    const force = (dist - 140) * 0.005 * alpha
    const fx = (dx / dist) * force, fy = (dy / dist) * force
    if (a.fx == null) { a.vx += fx; a.vy += fy }
    if (b.fx == null) { b.vx -= fx; b.vy -= fy }
  }

  for (const n of nodes) {
    if (n.fx != null) continue
    n.vx += (width / 2 - n.x) * 0.001 * alpha
    n.vy += (height / 2 - n.y) * 0.001 * alpha
    n.vx *= damping
    n.vy *= damping
    n.x += n.vx
    n.y += n.vy
    n.x = Math.max(n.r + 10, Math.min(width - n.r - 10, n.x))
    n.y = Math.max(n.r + 10, Math.min(height - n.r - 10, n.y))
  }
}

/* ────────────────────────────────────────────────────────────────────
 * Component
 * ──────────────────────────────────────────────────────────────────── */

export default function SkillGraphPage({ showUsage = true }: { showUsage?: boolean } = {}) {
  const svgRef = useRef<SVGSVGElement>(null)
  const nodesRef = useRef<SkillNode[]>([])
  const alphaRef = useRef(1)
  const [, setTick] = useState(0)
  const [hovered, setHovered] = useState<string | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [filter, setFilter] = useState<NodeType | 'all'>('all')
  const [viewMode, setViewMode] = useState<ViewMode>('network')
  const [usageData, setUsageData] = useState<UsageData | null>(null)
  const dragRef = useRef<{ id: string; startX: number; startY: number; moved: boolean } | null>(null)
  const detailRef = useRef<HTMLDivElement>(null)
  const viewportRef = useRef<HTMLDivElement>(null)
  const revealDetailsRef = useRef(false)
  const [dimensions, setDimensions] = useState({ w: 900, h: 600 })

  const containerRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const ro = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect
      setDimensions({ w: width, h: height })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Load usage data only where telemetry is configured.
  useEffect(() => {
    if (!showUsage) return
    fetch('/skill-usage.json')
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d) setUsageData(d as UsageData) })
      .catch(() => {})
  }, [showUsage])

  useEffect(() => {
    nodesRef.current = initNodes(dimensions.w, dimensions.h)
    if (viewMode === 'layered') {
      applyLayeredLayout(nodesRef.current, dimensions.w, dimensions.h)
      alphaRef.current = 0
    } else {
      alphaRef.current = 1
    }
  }, [dimensions.w, dimensions.h, viewMode])

  // Simulation with alpha decay — settles then stops re-rendering.
  // loopRef lets drag restart the loop when alpha is bumped.
  const loopRunningRef = useRef(false)
  const tickRef = useRef(0)
  const dimensionsRef = useRef(dimensions)
  dimensionsRef.current = dimensions
  const startLoop = useCallback(() => {
    if (loopRunningRef.current) return
    loopRunningRef.current = true
    function loop() {
      if (alphaRef.current > 0.001) {
        simulate(nodesRef.current, rawEdges, dimensionsRef.current.w, dimensionsRef.current.h, alphaRef.current)
        alphaRef.current *= 0.985
        tickRef.current++
        setTick(tickRef.current)
        requestAnimationFrame(loop)
      } else {
        tickRef.current++
        setTick(tickRef.current)
        loopRunningRef.current = false
      }
    }
    requestAnimationFrame(loop)
  }, [dimensions.w, dimensions.h])

  const startLoopRef = useRef(startLoop)
  startLoopRef.current = startLoop

  useEffect(() => {
    startLoop()
  }, [startLoop])

  const toggleNodeSelection = useCallback((id: string) => {
    setSelected(prev => prev === id ? null : id)
  }, [])

  // Click vs drag: use mousedown/mousemove/mouseup (reliable in SVG unlike pointer events).
  // Track movement distance: <5px = click (select), >=5px = drag (reposition).
  useEffect(() => {
    function onMouseMove(e: MouseEvent) {
      if (!dragRef.current) return
      const dx = e.clientX - dragRef.current.startX
      const dy = e.clientY - dragRef.current.startY
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragRef.current.moved = true
      if (!dragRef.current.moved) return
      const node = nodesRef.current.find(n => n.id === dragRef.current!.id)
      if (!node) return
      const svgRect = svgRef.current?.getBoundingClientRect()
      if (!svgRect) return
      node.fx = e.clientX - svgRect.left
      node.fy = e.clientY - svgRect.top
      node.x = node.fx; node.y = node.fy
      alphaRef.current = Math.max(alphaRef.current, 0.15)
      startLoopRef.current()
    }
    function onMouseUp() {
      if (!dragRef.current) return
      const { id, moved } = dragRef.current
      const node = nodesRef.current.find(n => n.id === id)
      if (node) { node.fx = null; node.fy = null }
      if (!moved) {
        revealDetailsRef.current = true
        toggleNodeSelection(id)
      }
      dragRef.current = null
    }
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
    return () => {
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
    }
  }, [toggleNodeSelection])

  const handleNodeMouseDown = useCallback((e: React.MouseEvent, id: string) => {
    e.preventDefault()
    e.stopPropagation()
    const node = nodesRef.current.find(n => n.id === id)
    if (!node) return
    dragRef.current = { id, startX: e.clientX, startY: e.clientY, moved: false }
    node.fx = node.x; node.fy = node.y
  }, [])

  useEffect(() => {
    if (revealDetailsRef.current && selected && window.matchMedia('(max-width: 1100px), (max-height: 500px)').matches) {
      detailRef.current?.scrollIntoView({ block: 'start' })
    }
    revealDetailsRef.current = false
  }, [selected])

  // Derived
  const nodes = nodesRef.current
  const nodeMap = new Map(nodes.map(n => [n.id, n]))
  const edges = rawEdges
  const filteredNodes = filter === 'all' ? nodes : nodes.filter(n => n.type === filter)
  const filteredIds = new Set(filteredNodes.map(n => n.id))

  const connectedToHovered = new Set<string>()
  if (hovered) {
    connectedToHovered.add(hovered)
    edges.forEach(e => {
      if (e.source === hovered) connectedToHovered.add(e.target)
      if (e.target === hovered) connectedToHovered.add(e.source)
    })
  }

  const selectedNode = selected ? nodeMap.get(selected) : null
  const outEdges = selected ? edges.filter(e => e.source === selected) : []
  const inEdges = selected ? edges.filter(e => e.target === selected) : []
  const commandCount = nodes.filter(n => n.type === 'command').length
  const agentCount = nodes.filter(n => n.type === 'agent').length

  return (
    <div className="skill-graph-page">
      {/* Header */}
      <div className="skill-graph-header" style={{
        borderBottom: '1px solid var(--color-border)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        flexShrink: 0,
      }}>
        <div>
          <h1 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 2 }}>
            Skill Graph
          </h1>
          <p style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
            Interactive map of all AI skills, agents, and rules powering this project
          </p>
        </div>
        <div className="skill-graph-header-controls">
          {/* View toggle */}
          <div style={{ display: 'flex', gap: 2, background: 'var(--color-surface)', borderRadius: 6, padding: 2, border: '1px solid var(--color-border)' }}>
            {(['network', 'layered'] as ViewMode[]).map(m => (
              <button key={m} onClick={() => setViewMode(m)} style={{
                background: viewMode === m ? 'var(--color-surface-2)' : 'transparent',
                border: 'none', borderRadius: 4, padding: '4px 12px', cursor: 'pointer',
                fontSize: '11px', fontWeight: viewMode === m ? 600 : 400,
                color: viewMode === m ? 'var(--color-text-primary)' : 'var(--color-text-muted)',
                transition: 'all 0.15s',
              }}>
                {m === 'network' ? 'Network' : 'Layered'}
              </button>
            ))}
          </div>

          {/* Stats */}
          <div className="skill-graph-stats" style={{ display: 'flex', fontSize: '11px', color: 'var(--color-text-muted)' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '18px', fontWeight: 600, color: '#6366f1', lineHeight: 1 }}>{commandCount}</div>
              commands
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '18px', fontWeight: 600, color: '#22c55e', lineHeight: 1 }}>{agentCount}</div>
              agents
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '18px', fontWeight: 600, color: 'var(--color-text-primary)', lineHeight: 1 }}>{edges.length}</div>
              connections
            </div>
          </div>
        </div>
      </div>

      {/* Main */}
      <div className="skill-graph-main">
        {/* Canvas */}
        <div className="skill-graph-canvas">
          {/* Filters */}
          <div className="skill-graph-filters" style={{ display: 'flex', gap: 4 }}>
            {(['all', 'command', 'agent', 'rule'] as const).map(f => (
              <button key={f} onClick={() => setFilter(f === filter ? 'all' : f)}
                style={{
                  background: filter === f ? (f === 'all' ? 'rgba(99,102,241,0.15)' : TYPE_COLOR[f as NodeType] + '20') : 'rgba(15,15,18,0.9)',
                  border: `1px solid ${filter === f ? (f === 'all' ? '#6366f1' : TYPE_COLOR[f as NodeType]) : 'var(--color-border)'}`,
                  borderRadius: 6, padding: '5px 12px', cursor: 'pointer',
                  fontSize: '11px', fontFamily: 'Inter, system-ui, sans-serif',
                  color: filter === f ? 'var(--color-text-primary)' : 'var(--color-text-muted)',
                  transition: 'all 0.15s',
                }}>
                {f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1) + 's'}
              </button>
            ))}
          </div>
          <p className="skill-graph-pan-hint">Swipe or scroll to explore · Tap a node for details</p>
          <div ref={viewportRef} className="skill-graph-viewport">
          <div ref={containerRef} className="skill-graph-surface" data-view-mode={viewMode}>
          <svg ref={svgRef} role="group" aria-label="Skill graph nodes" width={dimensions.w} height={dimensions.h}
            style={{ background: 'var(--color-bg)' }}
            onMouseDown={() => { if (!dragRef.current) setSelected(null) }}
          >
            <defs>
              {(['dispatch','review','chain'] as EdgeType[]).map(t => (
                <marker key={t} id={`arr-${t}`} viewBox="0 -4 8 8"
                  refX="18" refY="0" markerWidth="5" markerHeight="5" orient="auto">
                  <path d="M0,-3L7,0L0,3" fill={EDGE_COLOR[t]} opacity="0.6"/>
                </marker>
              ))}
              <filter id="glow">
                <feGaussianBlur stdDeviation="4" result="b"/>
                <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
              </filter>
            </defs>

            {/* Layer labels + bands for layered view */}
            {viewMode === 'layered' && (() => {
              const layerOrder: { type: NodeType; label: string }[] = [
                { type: 'rule', label: 'RULES' },
                { type: 'command', label: 'COMMANDS' },
                { type: 'agent', label: 'AGENTS' },
              ]
              const padding = 60
              const bandH = (dimensions.h - padding * 2) / (layerOrder.length - 1)
              return layerOrder.map((layer, li) => {
                const y = padding + bandH * li
                return (
                  <g key={layer.type}>
                    <rect x={0} y={y - bandH * 0.4} width={dimensions.w} height={bandH * 0.8}
                      fill={TYPE_COLOR[layer.type]} opacity={0.03} rx={0} />
                    <text x={14} y={y - bandH * 0.4 + 16}
                      fontSize="9" fontWeight={600} fill={TYPE_COLOR[layer.type]}
                      opacity={0.5} letterSpacing="0.1em"
                      fontFamily="Inter, system-ui, sans-serif"
                    >{layer.label}</text>
                  </g>
                )
              })
            })()}

            {edges.map((e, i) => {
              const s = nodeMap.get(e.source), t = nodeMap.get(e.target)
              if (!s || !t) return null
              const visible = filteredIds.has(e.source) || filteredIds.has(e.target)
              const dimF = filter !== 'all' && !visible
              const dimH = hovered && !connectedToHovered.has(e.source) && !connectedToHovered.has(e.target)
              const hiH = hovered && (e.source === hovered || e.target === hovered)
              return (
                <line key={i}
                  x1={s.x} y1={s.y} x2={t.x} y2={t.y}
                  stroke={EDGE_COLOR[e.type]}
                  strokeWidth={hiH ? 2 : 1.2}
                  strokeOpacity={dimF ? 0.04 : dimH ? 0.06 : hiH ? 0.7 : 0.2}
                  strokeDasharray={e.type === 'review' ? '5,4' : e.type === 'chain' ? '3,3' : undefined}
                  markerEnd={`url(#arr-${e.type})`}
                />
              )
            })}

            {nodes.map(n => {
              const dimF = filter !== 'all' && !filteredIds.has(n.id)
              const dimH = hovered && !connectedToHovered.has(n.id)
              const isH = n.id === hovered
              const isS = n.id === selected
              const opacity = dimF ? 0.08 : dimH ? 0.15 : 1
              const usage = usageData?.usage[n.id]
              const maxCount = usageData ? Math.max(...Object.values(usageData.usage).map(u => u.count), 1) : 1
              const heatOpacity = usage ? Math.min(0.4, (usage.count / maxCount) * 0.4 + 0.05) : 0
              return (
                <g key={n.id} className="skill-graph-node" style={{ cursor: 'pointer' }}
                  role="button" tabIndex={0} aria-label={`${n.title} (${n.label})`} aria-pressed={isS}
                  onFocus={e => {
                    const ring = e.currentTarget.querySelector('.skill-graph-focus-ring')
                    ring?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
                  }}
                  onKeyDown={e => {
                    if (e.key !== 'Enter' && e.key !== ' ') return
                    e.preventDefault()
                    if (!e.repeat) toggleNodeSelection(n.id)
                  }}
                  onClick={e => {
                    // Assistive-technology clicks have no pointer mouseup.
                    if (e.detail === 0) toggleNodeSelection(n.id)
                  }}
                  onMouseDown={e => handleNodeMouseDown(e, n.id)}
                  onMouseEnter={() => setHovered(n.id)}
                  onMouseLeave={() => setHovered(null)}
                >
                  <circle cx={n.x} cy={n.y} r={n.r + 8}
                    fill={TYPE_COLOR[n.type]} opacity={opacity * 0.08}
                    filter="url(#glow)" style={{ pointerEvents: 'none' }}
                  />
                  {/* Usage heat ring */}
                  {heatOpacity > 0 && (
                    <circle cx={n.x} cy={n.y} r={n.r + 4}
                      fill="none" stroke={TYPE_COLOR[n.type]}
                      strokeWidth={2} strokeOpacity={heatOpacity * opacity}
                      strokeDasharray={`${(2 * Math.PI * (n.r + 4)) * (usage!.count / maxCount)}`}
                      style={{ pointerEvents: 'none' }}
                    />
                  )}
                  <circle cx={n.x} cy={n.y} r={n.r}
                    fill={TYPE_COLOR[n.type] + '18'}
                    stroke={TYPE_COLOR[n.type]}
                    strokeWidth={isH || isS ? 3 : 1.8}
                    strokeOpacity={0.8} opacity={opacity}
                  />
                  <circle className="skill-graph-focus-ring" cx={n.x} cy={n.y} r={n.r + 6}
                    fill="none" stroke="var(--color-text-primary)" strokeWidth={2}
                    style={{ pointerEvents: 'none' }}
                  />
                  <circle className="skill-graph-hit-target" cx={n.x} cy={n.y} r={Math.max(n.r, 22)} fill="transparent" />
                  {/* Usage count badge */}
                  {usage && usage.count > 0 && (
                    <>
                      <circle cx={n.x + n.r * 0.7} cy={n.y - n.r * 0.7} r={7}
                        fill="var(--color-surface)" stroke={TYPE_COLOR[n.type]}
                        strokeWidth={1} opacity={opacity}
                        style={{ pointerEvents: 'none' }}
                      />
                      <text x={n.x + n.r * 0.7} y={n.y - n.r * 0.7 + 3.5}
                        textAnchor="middle" fontSize="8" fontWeight={700}
                        fill={TYPE_COLOR[n.type]} opacity={opacity}
                        fontFamily="'JetBrains Mono', monospace"
                        style={{ pointerEvents: 'none' }}
                      >{usage.count}</text>
                    </>
                  )}
                  <text x={n.x} y={n.y + n.r + 14}
                    textAnchor="middle" fill="var(--color-text-primary)"
                    fontSize="10" fontWeight={500}
                    fontFamily="Inter, system-ui, sans-serif"
                    opacity={opacity} style={{ pointerEvents: 'none' }}
                  >{n.label}</text>
                </g>
              )
            })}
          </svg>
          </div>
          </div>

          {/* Legend */}
          <div className="skill-graph-legend" style={{
            background: 'rgba(15,15,18,0.92)', backdropFilter: 'blur(8px)',
            border: '1px solid var(--color-border)', borderRadius: 8,
            padding: '12px 16px', fontSize: '10px', color: 'var(--color-text-muted)',
            display: 'flex',
          }}>
            <div style={{ fontSize: '9px', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Nodes</div>
            {(Object.entries(TYPE_LABEL) as [NodeType, string][]).map(([t, l]) => (
              <div key={t} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: TYPE_COLOR[t] }} />{l}
              </div>
            ))}
            <div style={{ fontSize: '9px', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Edges</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <svg width="20" height="8"><line x1="0" y1="4" x2="20" y2="4" stroke="#6366f1" strokeWidth="1.5"/></svg>dispatches
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <svg width="20" height="8"><line x1="0" y1="4" x2="20" y2="4" stroke="#22c55e" strokeWidth="1.5" strokeDasharray="4,3"/></svg>reviews
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <svg width="20" height="8"><line x1="0" y1="4" x2="20" y2="4" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="3,3"/></svg>chains to
            </div>
          </div>


        </div>

        {/* ── Detail panel ────────────────────────────────────────── */}
        {selectedNode && (
          <div ref={detailRef} className="skill-graph-details" style={{
            background: 'var(--color-surface)',
            overflowY: 'auto', flexShrink: 0,
          }}>
            {/* Header */}
            <div style={{ padding: '20px 22px 16px', borderBottom: '1px solid var(--color-border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <span style={{
                  fontSize: '9px', textTransform: 'uppercase', letterSpacing: '0.08em',
                  padding: '3px 8px', borderRadius: 4, fontWeight: 600,
                  background: TYPE_COLOR[selectedNode.type] + '20',
                  color: TYPE_COLOR[selectedNode.type],
                }}>{selectedNode.type}</span>
                <span style={{ fontSize: '13px', fontWeight: 600, fontFamily: "'JetBrains Mono', monospace", color: 'var(--color-text-primary)' }}>
                  {selectedNode.label}
                </span>
                <button aria-label="Close skill details" onClick={() => {
                  setSelected(null)
                  if (window.matchMedia('(max-width: 1100px), (max-height: 500px)').matches) {
                    viewportRef.current?.scrollIntoView({ block: 'nearest' })
                  }
                }} style={{
                  marginLeft: 'auto', background: 'none', border: 'none',
                  color: 'var(--color-text-muted)', cursor: 'pointer', fontSize: 16, padding: 4,
                }}>&times;</button>
              </div>
              <h2 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--color-text-primary)', margin: 0, lineHeight: 1.3 }}>
                {selectedNode.title}
              </h2>
            </div>

            {/* Summary */}
            <div style={{ padding: '16px 22px', borderBottom: '1px solid var(--color-border)' }}>
              <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.65, color: 'var(--color-text-secondary)' }}>
                {selectedNode.summary}
              </p>
              <div style={{
                marginTop: 10, padding: '8px 12px', borderRadius: 6,
                background: TYPE_COLOR[selectedNode.type] + '08',
                border: `1px solid ${TYPE_COLOR[selectedNode.type]}15`,
                fontSize: '11px', color: 'var(--color-text-muted)', lineHeight: 1.5,
              }}>
                {TYPE_EXPLAIN[selectedNode.type]}
              </div>
            </div>

            {/* How it works */}
            <div style={{ padding: '16px 22px', borderBottom: '1px solid var(--color-border)' }}>
              <div style={secLabel}>How it works</div>
              <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 6 }}>
                {selectedNode.details.map((d, i) => (
                  <li key={i} style={{ display: 'flex', gap: 8, fontSize: '12px', lineHeight: 1.55, color: 'var(--color-text-secondary)' }}>
                    <span style={{
                      flexShrink: 0, width: 18, height: 18, borderRadius: '50%',
                      background: 'var(--color-surface-2)', border: '1px solid var(--color-border)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '9px', fontWeight: 600, color: 'var(--color-text-muted)',
                      marginTop: 1,
                    }}>{i + 1}</span>
                    {d}
                  </li>
                ))}
              </ul>
            </div>

            {/* Connections */}
            {(outEdges.length > 0 || inEdges.length > 0) && (
              <div style={{ padding: '16px 22px', borderBottom: '1px solid var(--color-border)' }}>
                {outEdges.length > 0 && (
                  <>
                    <div style={secLabel}>Sends work to</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: inEdges.length > 0 ? 12 : 0 }}>
                      {outEdges.map((e, i) => {
                        const t = nodeMap.get(e.target)
                        return (
                          <div key={i} onClick={() => setSelected(e.target)}
                            style={{
                              display: 'flex', alignItems: 'center', gap: 8,
                              padding: '5px 10px', borderRadius: 6, cursor: 'pointer',
                              background: 'var(--color-surface-2)', border: '1px solid var(--color-border)',
                              transition: 'border-color 0.15s', fontSize: '12px',
                            }}
                            onMouseEnter={ev => { (ev.currentTarget).style.borderColor = TYPE_COLOR[t?.type ?? 'command'] }}
                            onMouseLeave={ev => { (ev.currentTarget).style.borderColor = 'var(--color-border)' }}
                          >
                            <div style={{ width: 6, height: 6, borderRadius: '50%', background: TYPE_COLOR[t?.type ?? 'command'], flexShrink: 0 }} />
                            <span style={{ color: 'var(--color-text-primary)', fontWeight: 500, flex: 1 }}>{t?.label}</span>
                            <span style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>{e.label}</span>
                          </div>
                        )
                      })}
                    </div>
                  </>
                )}
                {inEdges.length > 0 && (
                  <>
                    <div style={secLabel}>Receives from</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {inEdges.map((e, i) => {
                        const s = nodeMap.get(e.source)
                        return (
                          <div key={i} onClick={() => setSelected(e.source)}
                            style={{
                              display: 'flex', alignItems: 'center', gap: 8,
                              padding: '5px 10px', borderRadius: 6, cursor: 'pointer',
                              background: 'var(--color-surface-2)', border: '1px solid var(--color-border)',
                              transition: 'border-color 0.15s', fontSize: '12px',
                            }}
                            onMouseEnter={ev => { (ev.currentTarget).style.borderColor = TYPE_COLOR[s?.type ?? 'command'] }}
                            onMouseLeave={ev => { (ev.currentTarget).style.borderColor = 'var(--color-border)' }}
                          >
                            <div style={{ width: 6, height: 6, borderRadius: '50%', background: TYPE_COLOR[s?.type ?? 'command'], flexShrink: 0 }} />
                            <span style={{ color: 'var(--color-text-primary)', fontWeight: 500, flex: 1 }}>{s?.label}</span>
                            <span style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>{e.label}</span>
                          </div>
                        )
                      })}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Usage stats */}
            {usageData && (
              <div style={{ padding: '16px 22px', borderBottom: '1px solid var(--color-border)' }}>
                <div style={secLabel}>Usage</div>
                {(() => {
                  const u = usageData.usage[selectedNode.id]
                  if (!u) return (
                    <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', fontStyle: 'italic' }}>
                      No usage recorded yet
                    </div>
                  )
                  const lastDate = new Date(u.lastUsed)
                  const ago = Math.floor((Date.now() - lastDate.getTime()) / (1000 * 60 * 60 * 24))
                  const agoLabel = ago === 0 ? 'today' : ago === 1 ? 'yesterday' : `${ago}d ago`
                  return (
                    <div style={{ display: 'flex', gap: 16 }}>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{
                          fontFamily: "'JetBrains Mono', monospace", fontSize: '20px',
                          fontWeight: 600, color: TYPE_COLOR[selectedNode.type], lineHeight: 1,
                        }}>{u.count}</div>
                        <div style={{ fontSize: '10px', color: 'var(--color-text-muted)', marginTop: 2 }}>invocations</div>
                      </div>
                      <div>
                        <div style={{
                          fontFamily: "'JetBrains Mono', monospace", fontSize: '12px',
                          color: 'var(--color-text-secondary)',
                        }}>{agoLabel}</div>
                        <div style={{ fontSize: '10px', color: 'var(--color-text-muted)', marginTop: 2 }}>last used</div>
                      </div>
                    </div>
                  )
                })()}
                {/* Recent events for this node */}
                {(() => {
                  const events = usageData.recentEvents
                    .filter(ev => ev.items.includes(selectedNode.id))
                    .slice(0, 5)
                  if (events.length === 0) return null
                  return (
                    <div style={{ marginTop: 10 }}>
                      <div style={{ fontSize: '10px', color: 'var(--color-text-muted)', marginBottom: 6 }}>Recent activity</div>
                      {events.map((ev, i) => (
                        <div key={i} style={{
                          fontSize: '11px', color: 'var(--color-text-secondary)',
                          padding: '4px 0', borderTop: i > 0 ? '1px solid var(--color-border)' : undefined,
                          lineHeight: 1.4,
                        }}>
                          <span style={{
                            fontFamily: "'JetBrains Mono', monospace", fontSize: '9px',
                            color: 'var(--color-text-muted)', marginRight: 8,
                          }}>{new Date(ev.timestamp).toLocaleDateString()}</span>
                          {ev.task}
                        </div>
                      ))}
                    </div>
                  )
                })()}
              </div>
            )}

            {/* File path */}
            <div style={{ padding: '14px 22px' }}>
              <div style={secLabel}>Source file</div>
              <div style={{
                fontFamily: "'JetBrains Mono', monospace", fontSize: '10px',
                color: 'var(--color-text-muted)', wordBreak: 'break-all',
                padding: '6px 10px', borderRadius: 6,
                background: 'var(--color-surface-2)', border: '1px solid var(--color-border)',
              }}>
                {selectedNode.path}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

const secLabel: React.CSSProperties = {
  fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.08em',
  color: 'var(--color-text-muted)', marginBottom: 8, fontWeight: 600,
}
