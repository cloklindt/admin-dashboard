import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { z } from 'zod'
import { readFileSync, writeFileSync, existsSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import { recordSession, readSummary } from './development-telemetry.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const DATA_FILE = resolve(__dirname, '../../public/skill-usage.json')
const MAX_EVENTS = 50

function readData() {
  if (!existsSync(DATA_FILE)) {
    return { lastUpdated: new Date().toISOString(), usage: {}, recentEvents: [] }
  }
  try {
    return JSON.parse(readFileSync(DATA_FILE, 'utf-8'))
  } catch {
    return { lastUpdated: new Date().toISOString(), usage: {}, recentEvents: [] }
  }
}

function writeData(data) {
  writeFileSync(DATA_FILE, JSON.stringify(data, null, 2) + '\n', 'utf-8')
}

const server = new McpServer({
  name: 'skill-usage',
  version: '1.0.0',
})

server.tool(
  'log_skill_usage',
  'Log usage of skills, agents, or rules after completing a task. Call this after every non-trivial task.',
  {
    items: z.array(z.object({
      id: z.string().describe('Skill/agent/rule identifier (e.g. "ship", "backend", "skill-graph")'),
      type: z.enum(['command', 'agent', 'rule']).describe('Whether this is a command/skill, agent, or rule'),
    })).describe('List of skills, agents, and rules that were applied'),
    task: z.string().describe('Brief description of the task that was completed'),
  },
  async ({ items, task }) => {
    const data = readData()
    const now = new Date().toISOString()

    for (const item of items) {
      if (!data.usage[item.id]) {
        data.usage[item.id] = { count: 0, lastUsed: now, type: item.type }
      }
      data.usage[item.id].count++
      data.usage[item.id].lastUsed = now
      data.usage[item.id].type = item.type
    }

    data.recentEvents.unshift({
      timestamp: now,
      items: items.map(i => i.id),
      types: items.map(i => i.type),
      task,
    })
    if (data.recentEvents.length > MAX_EVENTS) {
      data.recentEvents = data.recentEvents.slice(0, MAX_EVENTS)
    }

    data.lastUpdated = now
    writeData(data)

    return {
      content: [{
        type: 'text',
        text: `Logged ${items.length} item(s): ${items.map(i => i.id).join(', ')}`,
      }],
    }
  }
)

server.tool(
  'get_skill_usage',
  'Retrieve skill usage statistics and recent events. Use to check which skills are used most or when a skill was last invoked.',
  {
    skill_id: z.string().optional().describe('Filter to a specific skill/agent/rule ID. Omit for all.'),
  },
  async ({ skill_id }) => {
    const data = readData()

    if (skill_id) {
      const usage = data.usage[skill_id]
      const events = data.recentEvents.filter(e => e.items.includes(skill_id))
      return {
        content: [{
          type: 'text',
          text: JSON.stringify({
            id: skill_id,
            usage: usage || null,
            recentEvents: events.slice(0, 10),
          }, null, 2),
        }],
      }
    }

    // Summary: sorted by count descending
    const sorted = Object.entries(data.usage)
      .sort(([, a], [, b]) => b.count - a.count)
      .map(([id, u]) => ({ id, ...u }))

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          lastUpdated: data.lastUpdated,
          totalInvocations: sorted.reduce((sum, s) => sum + s.count, 0),
          skills: sorted,
          recentEvents: data.recentEvents.slice(0, 10),
        }, null, 2),
      }],
    }
  }
)


// Outcome telemetry is deliberately separate from public/skill-usage.json.
const taskCount = z.number().int().nonnegative();
const opaqueId = z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/);
server.tool('log_development_session',
  'Record one completed development task using opaque IDs, timestamps and numeric outcomes only. Do not send prompts, URLs, paths, personal data or secrets.',
  {
    id:opaqueId, project:opaqueId,
    outcome:z.enum(['verified','failed','abandoned']),
    approvedAt:z.string(), verifiedAt:z.string().optional(), shipped:z.boolean(),
    verificationAttempts:taskCount, reviewCycles:taskCount, manualInterventions:taskCount,
    regressions:taskCount, journeysPassed:taskCount, journeysTotal:taskCount,
    costUsd:z.number().nonnegative().optional()
  }, async record => {
    recordSession(record);
    return {content:[{type:'text',text:'Development session recorded locally.'}]};
  });
server.tool('get_development_summary',
  'Summarize locally recorded development outcomes; optional opaque project ID and UTC since timestamp.',
  {project:opaqueId.optional(),since:z.string().optional()},
  async filter=>({content:[{type:'text',text:JSON.stringify(readSummary(filter),null,2)}]}));

const transport = new StdioServerTransport()
await server.connect(transport)
