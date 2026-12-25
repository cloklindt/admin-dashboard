import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readdirSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {recordSession,readSummary,validateSession} from '../development-telemetry.js';
const example={id:'T0',project:'P01',outcome:'verified',approvedAt:'2026-12-25T10:00:00Z',verifiedAt:'2026-12-25T10:10:00Z',shipped:false,verificationAttempts:1,reviewCycles:1,manualInterventions:0,regressions:0,journeysPassed:1,journeysTotal:1};
test('ten synthetic tasks record and aggregate; duplicate is refused',()=>{
 const dir=mkdtempSync(join(tmpdir(),'codex-metrics-'));
 try{
  for(let i=0;i<10;i++) recordSession({...example,id:'T'+i,project:i<5?'P01':'P02',verificationAttempts:i%2+1,shipped:i===0,costUsd:i<5?2:undefined},dir);
  const stats=readSummary({},dir);
  assert.equal(stats.sessions,10); assert.equal(stats.verified,10); assert.equal(stats.shipped,1);
  assert.equal(stats.medianMinutes,10); assert.equal(stats.p90Minutes,10); assert.equal(stats.firstPassVerified,.5);
  assert.equal(stats.knownCostCoverage,.5); assert.equal(stats.meanKnownCostPerVerified,2);
  assert.equal(readSummary({project:'P01'},dir).sessions,5);
  assert.equal(readSummary({since:'2026-12-26T00:00:00Z'},dir).sessions,0);
  assert.throws(()=>recordSession(example,dir),/EEXIST/); assert.equal(readdirSync(dir).length,10);
  assert.equal(statSync(join(dir,'T0.json')).mode & 0o777,0o600);
 } finally {rmSync(dir,{recursive:true,force:true});}
});
test('reject free text and false verified evidence',()=>{
 assert.throws(()=>validateSession({...example,prompt:'private data'}),/Unknown field/);
 assert.throws(()=>validateSession({...example,verifiedAt:undefined}),/must agree/);
 assert.throws(()=>validateSession({...example,journeysPassed:2}),/Inconsistent/);
});
