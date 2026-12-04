'use client';
import {useEffect,useState} from 'react';
import {api} from './AdminShell';
import {initialDatasets,recordCategories,recordFormats,recordTeams,type DatasetInput} from '../../lib/cricket-records/contract';
type EnvironmentDiagnostics={apiKeyConfigured:boolean;apiKeySource:string|null;apiKeyFingerprint:string|null;databaseTargetFingerprint:string|null;environment:string;functionRegion:string|null;commit:string|null};
type Status={environmentDiagnostics?:EnvironmentDiagnostics;used:number;limit:number;datasets:number;enabled:boolean;queue:{total:number;pending:number;due:number;running:number;failed:number;paused:boolean};attempts:{id:string;stats_type:string;match_type:number;record_year:number;team_id:number;opponent_id:number;started_at:string;status:string;row_count:number|null;error_message:string|null}[]};
type Diagnostic={ok:boolean;kind:string;url:string;keySource:string;requestHeaders:Record<string,string>;httpStatus:number|null;providerCode:number|null;headers:Record<string,string>;elapsedMs:number|null;rowCount:number|null;summary:string;error:string|null};
export default function RecordsAdmin(){
 const [status,setStatus]=useState<Status|null>(null);
 const [filters,setFilters]=useState<DatasetInput>({statsType:'mostRuns',matchType:1,year:0,team:0,opponent:0});
 const [diagnostic,setDiagnostic]=useState<Diagnostic|null>(null);
 const [providerHeaders,setProviderHeaders]=useState<Record<string,string>>({});
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState('');
 const [preview,setPreview]=useState<{headers:string[];rows:(string|number|null)[][]}|null>(null);
 async function refresh(){try{const data=await api('records/');setStatus(data);return data as Status;}catch(e){setMessage(e instanceof Error?e.message:'Unable to load records');return null;}}
 useEffect(()=>{void refresh()},[]);
 async function run(inputs:DatasetInput[]){
  setBusy(true);setMessage('Starting synchronization…');let done=0;
  try{const state=await refresh();if(!state?.enabled)throw new Error('Records import is not enabled.');
   const allowed=Math.max(0,state.limit-state.used);
   if(!allowed)throw new Error('Daily Records request budget reached.');
   for(const item of inputs.slice(0,allowed)){
    setMessage('Importing '+(done+1)+' of '+Math.min(inputs.length,allowed)+' datasets…');
    const data=await api('records/',{method:'POST',body:JSON.stringify(item)});
    setPreview(data.dataset);if(data.providerHeaders)setProviderHeaders(data.providerHeaders);done++;
   }
   setMessage(done+' dataset(s) saved. '+(inputs.length-done)+' dataset(s) not processed in this run.');
  }catch(e){setMessage(done+' saved. '+(e instanceof Error?e.message:'Sync failed'));}
  finally{setBusy(false);await refresh();}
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
 const canTest=!busy&&!!status&&status.used<status.limit;
 const canRun=!busy&&status?.enabled&&status.used<status.limit;
 return <><div className="admin-page-heading"><div><span className="admin-overline">DATA MANAGEMENT</span><h1>Cricket Records</h1><p>Import record datasets into PostgreSQL. Public pages read stored data only.</p></div><button className="admin-secondary" onClick={()=>void refresh()} disabled={busy}>Refresh status</button></div>
 {message&&<div className="admin-alert" role="status">{message}</div>}
 {status&&!status.enabled&&<div className="admin-alert">Imports are disabled until provider data usage rights and the populated response have been verified.</div>}
 <section className="admin-panel" style={{marginBottom:24}}><div className="admin-panel-heading"><h2>Synchronization</h2><span>{status?status.used+' / '+status.limit+' requests (rolling 24h) · '+status.datasets+' datasets':'Loading…'}</span></div>
 <div style={{padding:24,display:'grid',gap:16}}>
 <div style={{display:'flex',gap:12,flexWrap:'wrap'}}><button className="admin-primary" disabled={!canRun} onClick={()=>void run(initialDatasets())}>Import all-time records</button><button className="admin-secondary" disabled={!canRun} onClick={()=>void run(initialDatasets(new Date().getUTCFullYear()))}>Import current year</button></div>
 <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(145px,1fr))',gap:12}}>
 <label>Record<select style={{display:'block',width:'100%'}} value={filters.statsType} onChange={e=>setFilters({...filters,statsType:e.target.value})}>{recordCategories.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
 <label>Format<select style={{display:'block',width:'100%'}} value={filters.matchType} onChange={e=>setFilters({...filters,matchType:Number(e.target.value) as DatasetInput['matchType']})}>{recordFormats.map(f=><option key={f.id} value={f.id}>{f.label}</option>)}</select></label>
 <label>Year<select style={{display:'block',width:'100%'}} value={filters.year} onChange={e=>setFilters({...filters,year:Number(e.target.value)})}><option value={0}>All time</option>{Array.from({length:new Date().getUTCFullYear()-1876},(_,i)=>new Date().getUTCFullYear()-i).map(y=><option key={y}>{y}</option>)}</select></label>
 {(['team','opponent'] as const).map(field=><label key={field}>{field==='team'?'Team':'Opposition'}<select style={{display:'block',width:'100%'}} value={filters[field]} onChange={e=>{const n=Number(e.target.value);setFilters(old=>({...old,[field]:n,...(n&&n===old[field==='team'?'opponent':'team']?{[field==='team'?'opponent':'team']:0}:{})}));}}><option value={0}>All</option>{recordTeams.map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</select></label>)}
 </div><div><button className="admin-primary" disabled={!canRun} onClick={()=>void run([filters])}>Fetch &amp; save selected records</button></div></div></section>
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
 <section className="admin-panel" style={{marginBottom:24}}><div className="admin-panel-heading"><h2>Automatic synchronization queue</h2><span>{status?.queue.paused?'Paused':'Scheduled daily'}</span></div>
 <div style={{padding:24,display:'grid',gap:16}}>
 <p>{status?.queue.total??0} scheduled · {status?.queue.pending??0} not imported · {status?.queue.due??0} due · {status?.queue.running??0} running · {status?.queue.failed??0} retrying</p>
 <div style={{display:'flex',gap:12,flexWrap:'wrap'}}>
 <button className="admin-secondary" disabled={busy} onClick={()=>void queueAction('seed')}>Initialize / expand queue</button>
 <button className="admin-primary" disabled={!canRun||status?.queue.paused} onClick={()=>void queueAction('run')}>Process next batch</button>
 <button className="admin-secondary" disabled={busy||!status} onClick={()=>void queueAction(status?.queue.paused?'resume':'pause')}>{status?.queue.paused?'Resume':'Pause'} automatic sync</button>
 <button className="admin-secondary" disabled={busy} onClick={()=>void queueAction('enqueue',filters)}>Queue selected filters</button>
 </div><p>All-time and current-year data are prioritized. Historical and team records are imported gradually within the daily request budget.</p></div></section>
 {preview&&<section className="admin-panel" style={{marginBottom:24}}><div className="admin-panel-heading"><h2>Latest imported dataset</h2></div><div style={{overflowX:'auto',padding:20}}><table style={{width:'100%',textAlign:'left'}}><thead><tr>{preview.headers.map((h,i)=><th key={i}>{h}</th>)}</tr></thead><tbody>{preview.rows.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v??'—'}</td>)}</tr>)}</tbody></table></div></section>}
 <section className="admin-panel"><div className="admin-panel-heading"><h2>Recent import and diagnostic history</h2></div><div style={{overflowX:'auto',padding:20}}><table style={{width:'100%',textAlign:'left'}}><thead><tr>{['Record','Format','Year','Team / opposition','Started','Status','Rows','Error'].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{status?.attempts.map(a=><tr key={a.id}><td>{recordCategories.find(c=>c.id===a.stats_type)?.label??a.stats_type}</td><td>{recordFormats.find(f=>f.id===a.match_type)?.label}</td><td>{a.record_year||'All'}</td><td>{recordTeams.find(t=>t.id===a.team_id)?.label??'All'} / {recordTeams.find(t=>t.id===a.opponent_id)?.label??'All'}</td><td>{new Date(a.started_at).toLocaleString()}</td><td>{a.status}</td><td>{a.row_count??'—'}</td><td>{a.error_message??'—'}</td></tr>)}</tbody></table>{!status?.attempts.length&&<p>No imports yet.</p>}</div></section></>;
}
