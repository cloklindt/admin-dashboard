import { mkdirSync, readdirSync, readFileSync, writeFileSync, linkSync, unlinkSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';

export const DEFAULT_DIR = join(homedir(), '.codex-development-telemetry');
const counts = ['verificationAttempts','reviewCycles','manualInterventions','regressions','journeysPassed','journeysTotal'];
const fields = ['id','project','outcome','approvedAt','verifiedAt','shipped','costUsd',...counts];
const identifier = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/;
function instant(v) { return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/.test(v) && Number.isFinite(Date.parse(v)); }
export function validateSession(record) {
  if (!record || Object.keys(record).some(k => !fields.includes(k))) throw Error('Unknown field; free text prohibited');
  if (typeof record.id !== 'string' || typeof record.project !== 'string' || !identifier.test(record.id) || !identifier.test(record.project) || !['verified','failed','abandoned'].includes(record.outcome))
    throw Error('Invalid opaque identifiers or outcome');
  if (!instant(record.approvedAt) || (record.verifiedAt != null && (!instant(record.verifiedAt) || Date.parse(record.verifiedAt) < Date.parse(record.approvedAt))))
    throw Error('Invalid timestamps');
  if ((record.outcome === 'verified') !== (record.verifiedAt != null)) throw Error('Verified outcome and timestamp must agree');
  for (const k of counts) if (!Number.isSafeInteger(record[k]) || record[k] < 0) throw Error('Invalid count: '+k);
  if (typeof record.shipped !== 'boolean' || (record.shipped && record.outcome !== 'verified') ||
      (record.outcome === 'verified' && record.verificationAttempts < 1) || record.journeysPassed > record.journeysTotal)
    throw Error('Inconsistent verification or journey counts');
  if (record.costUsd != null && (typeof record.costUsd !== 'number' || !Number.isFinite(record.costUsd) || record.costUsd < 0))
    throw Error('Invalid cost');
  return record;
}
export function recordSession(record, dir = DEFAULT_DIR) {
  validateSession(record);
  mkdirSync(dir,{recursive:true,mode:0o700});
  const target=join(dir,record.id+'.json');
  const temp=join(dir,'.'+randomUUID()+'.tmp');
  try {
    writeFileSync(temp, JSON.stringify(record)+'\n',{flag:'wx',mode:0o600});
    linkSync(temp,target); // Atomic publication; duplicate IDs fail without overwriting.
  } finally { try { unlinkSync(temp); } catch (e) { if(e.code!=='ENOENT') throw e; } }
}
export function summarize(records) {
  records.forEach(validateSession);
  const verified=records.filter(r=>r.outcome==='verified');
  const durations=verified.map(r=>(Date.parse(r.verifiedAt)-Date.parse(r.approvedAt))/60000).sort((a,b)=>a-b);
  const percentile=p=>durations.length?durations[Math.ceil(p*durations.length)-1]:null;
  const sum=k=>records.reduce((a,r)=>a+r[k],0);
  const tested=records.filter(r=>r.verificationAttempts>0);
  const costs=verified.filter(r=>r.costUsd!=null);
  return {sessions:records.length,verified:verified.length,shipped:records.filter(r=>r.shipped).length,
    medianMinutes:durations.length ? (durations[Math.floor((durations.length-1)/2)]+durations[Math.floor(durations.length/2)])/2 : null,p90Minutes:percentile(.9),firstPassVerified: tested.length?verified.filter(r=>r.verificationAttempts===1).length/tested.length:null,
    reviewCycles:sum('reviewCycles'),manualInterventions:sum('manualInterventions'),regressions:sum('regressions'),
    journeySuccess:sum('journeysTotal')?sum('journeysPassed')/sum('journeysTotal'):null,
    meanKnownCostPerVerified:costs.length?costs.reduce((a,r)=>a+r.costUsd,0)/costs.length:null, knownCostCoverage:verified.length?costs.length/verified.length:null};
}
export function readSummary({project, since}={},dir=DEFAULT_DIR) {
  if (project!==undefined && !identifier.test(project)) throw Error('Invalid project identifier');
  if (since!==undefined && !instant(since)) throw Error('Invalid since timestamp');
  let names; try { names=readdirSync(dir); } catch(e) { if(e.code==='ENOENT') return summarize([]); throw e; }
  const records=names.filter(n=>/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}\.json$/.test(n)).map(n=>JSON.parse(readFileSync(join(dir,n),'utf8')));
  return summarize(records.filter(r=>(!project||r.project===project)&&(!since||Date.parse(r.approvedAt)>=Date.parse(since))));
}
