'use client';
import {useEffect,useState} from 'react';
import {api} from './AdminShell';
import {initialDatasets,recordCategories,recordFormats,recordTeams,type DatasetInput} from '../../lib/cricket-records/contract';
type EnvironmentDiagnostics={apiKeyConfigured:boolean;apiKeySource:string|null;apiKeyFingerprint:string|null;databaseTargetFingerprint:string|null;environment:string;functionRegion:string|null;commit:string|null};
type StoredSummary={stats_type:string;match_type:number;record_year:number;team_id:number;opponent_id:number;row_count:number;updated_at:string};
const keyOf=(x:DatasetInput)=>[x.statsType,x.matchType,x.year,x.team,x.opponent].join(':');
const inputFor=(d:StoredSummary):DatasetInput=>({statsType:d.stats_type,matchType:d.match_type as DatasetInput['matchType'],year:d.record_year,team:d.team_id,opponent:d.opponent_id});
const publicUrl=(x:DatasetInput)=>'/records/?'+new URLSearchParams({statsType:x.statsType,matchType:String(x.matchType),year:String(x.year),team:String(x.team),opponent:String(x.opponent)}).toString();
type Status={playerRows?:number;baseDatasets?:StoredSummary[];environmentDiagnostics?:EnvironmentDiagnostics;used:number;limit:number;datasets:number;enabled:boolean;queue:{total:number;pending:number;due:number;running:number;failed:number;paused:boolean};attempts:{id:string;stats_type:string;match_type:number;record_year:number;team_id:number;opponent_id:number;started_at:string;status:string;row_count:number|null;error_message:string|null}[]};
type Diagnostic={ok:boolean;kind:string;url:string;keySource:string;requestHeaders:Record<string,string>;httpStatus:number|null;providerCode:number|null;headers:Record<string,string>;elapsedMs:number|null;rowCount:number|null;summary:string;error:string|null};
export default function RecordsAdmin(){
 const [status,setStatus]=useState<Status|null>(null);
 const [filters,setFilters]=useState<DatasetInput>({statsType:'mostRuns',matchType:1,year:0,team:0,opponent:0});
 const [diagnostic,setDiagnostic]=useState<Diagnostic|null>(null);
 const [providerHeaders,setProviderHeaders]=useState<Record<string,string>>({});
 const [inventory,setInventory]=useState<StoredSummary[]>([]);
 const [offset,setOffset]=useState(0);
 const [previewLabel,setPreviewLabel]=useState('');
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState('');
 const [preview,setPreview]=useState<{headers:string[];rows:(string|number|null)[][]}|null>(null);
 async function refresh(){try{const data=await api('records/');setStatus(data);return data as Status;}catch(e){setMessage(e instanceof Error?e.message:'Unable to load records');return null;}}
 async function loadInventory(next=0){
  try{const data=await api('records/',{method:'POST',body:JSON.stringify({action:'listStored',offset:next})});setInventory(data.datasets);setOffset(next);}
  catch(e){setMessage(e instanceof Error?e.message:'Unable to list saved datasets');}
 }
 async function viewStored(input:DatasetInput){
  setBusy(true);setPreview(null);
  try{const data=await api('records/',{method:'POST',body:JSON.stringify({action:'readStored',input})});
   setPreview(data.dataset);setPreviewLabel((recordCategories.find(c=>c.id===input.statsType)?.label??input.statsType)+' · '+(recordFormats.find(f=>f.id===input.matchType)?.label??'')+' · '+(input.year||'All time'));
   setMessage(data.dataset?'Saved dataset loaded. No API request used.':'This selection has not been imported.');
  }catch(e){setMessage(e instanceof Error?e.message:'Unable to read dataset');}
  finally{setBusy(false);}
 }
 useEffect(()=>{void refresh();void loadInventory()},[]);
 async function run(inputs:DatasetInput[],missingOnly=false){
  setBusy(true);setMessage('Starting synchronization…');let done=0,skipped=0;
  try{const state=await refresh();if(!state?.enabled)throw new Error('Records import is not enabled.');
   const existing=new Set((state.baseDatasets??[]).map(d=>keyOf(inputFor(d))));
   const remaining=missingOnly?inputs.filter(x=>!existing.has(keyOf(x))):inputs;
   skipped=inputs.length-remaining.length;
   const allowed=Math.max(0,state.limit-state.used);
   if(remaining.length&&!allowed)throw new Error('Daily Records request budget reached.');
   for(const item of remaining.slice(0,allowed)){
    setMessage('Importing missing selections: '+(done+1)+' of '+Math.min(remaining.length,allowed)+' · '+skipped+' already saved…');
    const data=await api('records/',{method:'POST',body:JSON.stringify({...item,missingOnly})});
    setPreview(data.dataset);setPreviewLabel((recordCategories.find(c=>c.id===item.statsType)?.label??item.statsType)+' · '+(recordFormats.find(f=>f.id===item.matchType)?.label??'')+' · '+(item.year||'All time'));
    if(data.providerHeaders)setProviderHeaders(data.providerHeaders);
    if(data.skipped)skipped++;else done++;
   }
   setMessage(done+' dataset(s) saved. '+skipped+' already imported (skipped). '+(inputs.length-done-skipped)+' remaining.');
  }catch(e){setMessage(done+' saved; '+skipped+' already imported. '+(e instanceof Error?e.message:'Sync failed'));}
  finally{setBusy(false);await refresh();await loadInventory();}
 }
 async function queueAction(action:string,input?:DatasetInput){
  setBusy(true);setMessage('Processing queue action…');
  try{const result=await api('records/',{method:'POST',body:JSON.stringify({action,input})});
   setMessage(action==='run'?result.saved+' saved; '+result.failed+' failed. '+result.reason:'Queue updated.');
  }catch(e){setMessage(e instanceof Error?e.message:'Queue action failed');}
  finally{setBusy(false);await refresh();}
 }
 async function testProvider(action:'testCategories'|'testRecords'){
  setBusy(true);setDiagnostic(null);setMessage('Testing provider connection…');
  try{
   const result:Diagnostic=await api('records/',{method:'POST',body:JSON.stringify({action,input:filters})});
   setDiagnostic(result);setProviderHeaders(result.headers);
   setMessage(result.ok?'API test successful. No dataset was saved.':'API test failed. See diagnostics below.');
  }catch(e){setMessage(e instanceof Error?e.message:'API test failed');}
  finally{setBusy(false);await refresh();}
 }
 const baseKeys=new Set((status?.baseDatasets??[]).map(d=>keyOf(inputFor(d))));
 const allTimeDone=initialDatasets().filter(x=>baseKeys.has(keyOf(x))).length;
 const yearDone=initialDatasets(new Date().getUTCFullYear()).filter(x=>baseKeys.has(keyOf(x))).length;
 const canTest=!busy&&!!status&&status.used<status.limit;
 const canRun=!busy&&status?.enabled&&status.used<status.limit;
 return <><div className="admin-page-heading"><div><span className="admin-overline">DATA MANAGEMENT</span><h1>Cricket Records</h1><p>Import record datasets into PostgreSQL. Public pages read stored data only.</p></div><button className="admin-secondary" onClick={()=>{void refresh();void loadInventory(offset)}} disabled={busy}>Refresh status</button></div>
 {message&&<div className="admin-alert" role="status">{message}</div>}
 {status&&!status.enabled&&<div className="admin-alert">Imports are disabled until provider data usage rights and the populated response have been verified.</div>}
 <section className="admin-panel" style={{marginBottom:24}}><div className="admin-panel-heading"><h2>Synchronization</h2><span>{status?status.used+' / '+status.limit+' requests (rolling 24h) · '+status.datasets+' datasets · '+(status.playerRows??0)+' player-stat rows':'Loading…'}</span></div>
 <div style={{padding:24,display:'grid',gap:16}}>
 <div style={{display:'flex',gap:12,flexWrap:'wrap'}}><button className="admin-primary" disabled={!canRun} onClick={()=>void run(initialDatasets(),true)}>Import missing all-time records ({allTimeDone}/45)</button><button className="admin-secondary" disabled={!canRun} onClick={()=>void run(initialDatasets(new Date().getUTCFullYear()),true)}>Import missing current year ({yearDone}/45)</button></div>
 <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(145px,1fr))',gap:12}}>
 <label>Record<select style={{display:'block',width:'100%'}} value={filters.statsType} onChange={e=>setFilters({...filters,statsType:e.target.value})}>{recordCategories.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
 <label>Format<select style={{display:'block',width:'100%'}} value={filters.matchType} onChange={e=>setFilters({...filters,matchType:Number(e.target.value) as DatasetInput['matchType']})}>{recordFormats.map(f=><option key={f.id} value={f.id}>{f.label}</option>)}</select></label>
 <label>Year<select style={{display:'block',width:'100%'}} value={filters.year} onChange={e=>setFilters({...filters,year:Number(e.target.value)})}><option value={0}>All time</option>{Array.from({length:new Date().getUTCFullYear()-1876},(_,i)=>new Date().getUTCFullYear()-i).map(y=><option key={y}>{y}</option>)}</select></label>
 {(['team','opponent'] as const).map(field=><label key={field}>{field==='team'?'Team':'Opposition'}<select style={{display:'block',width:'100%'}} value={filters[field]} onChange={e=>{const n=Number(e.target.value);setFilters(old=>({...old,[field]:n,...(n&&n===old[field==='team'?'opponent':'team']?{[field==='team'?'opponent':'team']:0}:{})}));}}><option value={0}>All</option>{recordTeams.map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</select></label>)}
 </div><div><button className="admin-primary" disabled={!canRun} onClick={()=>void run([filters])}>Fetch / refresh selected records</button> <button className="admin-secondary" disabled={busy} onClick={()=>void viewStored(filters)}>View saved selection</button> <a href={publicUrl(filters)} target="_blank" rel="noreferrer">Open selection on website</a></div><p>Bulk imports skip saved datasets. Refreshing an individual selection intentionally makes a new provider request.</p></div></section>
 <section className="admin-panel" style={{marginBottom:24}}><div className="admin-panel-heading"><h2>RapidAPI diagnostics</h2><span>Read-only API tests</span></div>
 <div style={{padding:24,display:'grid',gap:16}}>
 <p>Test the category endpoint or the selected record filters above. Each test uses one request from the same rolling 24-hour budget. Tests never write player datasets.</p>
 <div style={{display:'flex',gap:12,flexWrap:'wrap'}}><button className="admin-secondary" disabled={!canTest} onClick={()=>void testProvider('testCategories')}>Test API connection (categories)</button><button className="admin-secondary" disabled={!canTest} onClick={()=>void testProvider('testRecords')}>Test selected player records</button></div>
 {status?.environmentDiagnostics&&<div style={{display:'grid',gap:6}}>
 <h3>Runtime configuration check</h3>
 <p>Compare fingerprints against your local environment. Neither the API key nor the database connection string is displayed. This check uses no RapidAPI requests.</p>
 <div>Runtime: {status.environmentDiagnostics.environment} · Region: {status.environmentDiagnostics.functionRegion??'Local / unavailable'} · Commit: {status.environmentDiagnostics.commit??'Unavailable'}</div>
 <div>API key configured: {status.environmentDiagnostics.apiKeyConfigured?'Yes':'No'} · Source: {status.environmentDiagnostics.apiKeySource??'None'}</div>
 <div>API key fingerprint: <code>{status.environmentDiagnostics.apiKeyFingerprint??'Unavailable'}</code></div>
 <div>Database target fingerprint: <code>{status.environmentDiagnostics.databaseTargetFingerprint??'Unavailable'}</code></div>
 <div><button className="admin-secondary" onClick={()=>void navigator.clipboard.writeText(JSON.stringify(status.environmentDiagnostics,null,2)).then(()=>setMessage('Runtime diagnostics copied.')).catch(()=>setMessage('Unable to copy runtime diagnostics.'))}>Copy runtime configuration</button></div>
 </div>}
 <div><b>Provider quota (last captured response): </b>{providerHeaders['x-ratelimit-requests-remaining']??'Unknown'} / {providerHeaders['x-ratelimit-requests-limit']??'Unknown'} remaining <span>· Provider quota and local budget are separate.</span></div>
 {diagnostic&&<><p><b>{diagnostic.ok?'Passed':'Failed'}</b> · HTTP {diagnostic.httpStatus??'Unavailable'}{diagnostic.providerCode!==null?' · Provider code '+diagnostic.providerCode:''}{diagnostic.elapsedMs!==null?' · '+diagnostic.elapsedMs+' ms':''}{diagnostic.rowCount!==null?' · '+diagnostic.rowCount+' player rows':''}</p>
 <p style={{overflowWrap:'anywhere'}}><b>GET </b>{diagnostic.url}</p><p>Credential source: {diagnostic.keySource} (value hidden) · Accept: application/json</p>
 {diagnostic.error&&<p style={{overflowWrap:'anywhere'}}>{diagnostic.error}</p>}
 <p style={{overflowWrap:'anywhere'}}>{diagnostic.summary}</p>
 <div style={{overflowX:'auto'}}><table style={{width:'100%',textAlign:'left'}}><thead><tr><th>Provider response header</th><th>Value</th></tr></thead><tbody>{Object.entries(diagnostic.headers).map(([name,value])=><tr key={name}><td>{name}</td><td style={{overflowWrap:'anywhere'}}>{value}</td></tr>)}</tbody></table></div>
 {!Object.keys(diagnostic.headers).length&&<p>No allowlisted response headers received.</p>}
 <div><button className="admin-secondary" onClick={()=>void navigator.clipboard.writeText(JSON.stringify(diagnostic,null,2)).then(()=>setMessage('Diagnostics copied.')).catch(()=>setMessage('Unable to copy diagnostics. Select and copy the displayed details.'))}>Copy diagnostics</button></div></>}
 </div></section>
 <section className="admin-panel" style={{marginBottom:24}}><div className="admin-panel-heading"><h2>Automatic synchronization queue</h2><span>{!status?'Loading':!status.enabled?'Imports disabled':status.queue.paused?'Paused':'Automatic queue'}</span></div>
 <div style={{padding:24,display:'grid',gap:16}}>
 <p>{status?.queue.total??0} scheduled · {status?.queue.pending??0} not imported · {status?.queue.due??0} due · {status?.queue.running??0} running · {status?.queue.failed??0} retrying</p>
 <div style={{display:'flex',gap:12,flexWrap:'wrap'}}>
 <button className="admin-secondary" disabled={busy} onClick={()=>void queueAction('seed')}>Initialize / expand queue</button>
 <button className="admin-primary" disabled={!canRun||status?.queue.paused} onClick={()=>void queueAction('run')}>Process next batch</button>
 <button className="admin-secondary" disabled={busy||!status} onClick={()=>void queueAction(status?.queue.paused?'resume':'pause')}>{status?.queue.paused?'Resume':'Pause'} automatic sync</button>
 <button className="admin-secondary" disabled={busy} onClick={()=>void queueAction('enqueue',filters)}>Queue selected filters</button>
 </div><p>All-time and current-year data are prioritized. Scheduled batches resume every 15 minutes when the GitHub Actions scheduler is configured, until the rolling 24-hour budget is reached. The daily Vercel job is a fallback. Manual requests and diagnostics count toward the same budget; saved datasets are not reimported until due for refresh.</p></div></section>
 <section className="admin-panel" style={{marginBottom:24}}><div className="admin-panel-heading"><h2>Saved datasets</h2><span>{status?.datasets??0} datasets · {status?.playerRows??0} player-stat rows</span></div>
 <div style={{padding:20,overflowX:'auto'}}><p>Persisted in PostgreSQL. View any saved dataset without using RapidAPI.</p>
 <table style={{width:'100%',textAlign:'left'}}><thead><tr>{['Record','Format','Year','Team / opposition','Rows','Last synchronized','Actions'].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{inventory.map(d=>{const x=inputFor(d);return <tr key={keyOf(x)}><td>{recordCategories.find(c=>c.id===x.statsType)?.label??x.statsType}</td><td>{recordFormats.find(f=>f.id===x.matchType)?.label}</td><td>{x.year||'All time'}</td><td>{recordTeams.find(t=>t.id===x.team)?.label??'All'} / {recordTeams.find(t=>t.id===x.opponent)?.label??'All'}</td><td>{d.row_count}</td><td>{new Date(d.updated_at).toLocaleString()}</td><td><button className="admin-secondary" disabled={busy} onClick={()=>{setFilters(x);void viewStored(x)}}>View saved</button> <a href={publicUrl(x)} target="_blank" rel="noreferrer">Public page</a></td></tr>})}</tbody></table>
 {!inventory.length&&<p>No saved datasets on this page.</p>}
 <div style={{display:'flex',gap:12,alignItems:'center',marginTop:16}}><button className="admin-secondary" disabled={busy||offset===0} onClick={()=>void loadInventory(Math.max(0,offset-50))}>Previous</button><span>{inventory.length?offset+1:0}–{offset+inventory.length} of {status?.datasets??0}</span><button className="admin-secondary" disabled={busy||offset+50>=(status?.datasets??0)} onClick={()=>void loadInventory(offset+50)}>Next</button></div>
 </div></section>
 {preview&&<section className="admin-panel" style={{marginBottom:24}}><div className="admin-panel-heading"><h2>Saved dataset: {previewLabel}</h2></div><div style={{overflowX:'auto',padding:20}}><table style={{width:'100%',textAlign:'left'}}><thead><tr>{preview.headers.map((h,i)=><th key={i}>{h}</th>)}</tr></thead><tbody>{preview.rows.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v??'—'}</td>)}</tr>)}</tbody></table></div></section>}
 <section className="admin-panel"><div className="admin-panel-heading"><h2>Recent import and diagnostic history</h2></div><div style={{overflowX:'auto',padding:20}}><table style={{width:'100%',textAlign:'left'}}><thead><tr>{['Record','Format','Year','Team / opposition','Started','Status','Rows','Error'].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{status?.attempts.map(a=><tr key={a.id}><td>{recordCategories.find(c=>c.id===a.stats_type)?.label??a.stats_type}</td><td>{recordFormats.find(f=>f.id===a.match_type)?.label}</td><td>{a.record_year||'All'}</td><td>{recordTeams.find(t=>t.id===a.team_id)?.label??'All'} / {recordTeams.find(t=>t.id===a.opponent_id)?.label??'All'}</td><td>{new Date(a.started_at).toLocaleString()}</td><td>{a.status}</td><td>{a.row_count??'—'}</td><td>{a.error_message??'—'}</td></tr>)}</tbody></table>{!status?.attempts.length&&<p>No imports yet.</p>}</div></section></>;
}
