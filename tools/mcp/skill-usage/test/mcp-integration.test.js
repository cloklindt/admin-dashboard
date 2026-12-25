import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
test('existing MCP exposes outcome tools; records stay in disposable private home',{timeout:10000},async()=>{
 const home=mkdtempSync(join(tmpdir(),'codex-outcome-mcp-'));
 const client=new Client({name:'synthetic-telemetry-test',version:'1.0.0'});
 const transport=new StdioClientTransport({command:process.execPath,args:[fileURLToPath(new URL('../server.js',import.meta.url))],env:{HOME:home,USERPROFILE:home},stderr:'pipe'});
 try{
  await client.connect(transport);
  const names=(await client.listTools()).tools.map(x=>x.name);
  for(const name of ['log_skill_usage','get_skill_usage','log_development_session','get_development_summary']) assert.ok(names.includes(name));
  const result=await client.callTool({name:'log_development_session',arguments:{id:'T1',project:'P01',outcome:'verified',approvedAt:'2026-12-25T10:00:00Z',verifiedAt:'2026-12-25T10:30:00Z',shipped:false,verificationAttempts:1,reviewCycles:0,manualInterventions:0,regressions:0,journeysPassed:1,journeysTotal:1}});
  assert.notEqual(result.isError,true);
  const summary=await client.callTool({name:'get_development_summary',arguments:{project:'P01'}});
  assert.equal(JSON.parse(summary.content[0].text).medianMinutes,30);
  assert.ok(existsSync(join(home,'.codex-development-telemetry','T1.json')));
 }finally{await client.close();rmSync(home,{recursive:true,force:true});}
});
