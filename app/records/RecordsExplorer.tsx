'use client';
import {useEffect,useRef,useState,type MouseEvent} from 'react';
import {recordGroups,recordCategories,recordFormats,recordTeams,type DatasetInput} from '../../lib/cricket-records/contract';
import {defaultRecordSelection,recordsParams,parseRecordParams,availableFilterValues,type PublicRecordsResult} from '../../lib/cricket-records/view-contract';
import styles from './records.module.css';

const ttl=60000;
const hrefFor=(x:DatasetInput)=>'/records/?'+recordsParams(x);
type CacheEntry={result:PublicRecordsResult;at:number};
type ResultState={key:string;result:PublicRecordsResult|null;error:string|null};
export default function RecordsExplorer({initialFilters,initial,invalid}:{initialFilters:DatasetInput;initial:PublicRecordsResult|null;invalid:boolean}){
 const [filters,setFilters]=useState(initialFilters);
 const initialKey=recordsParams(initialFilters);
 const [state,setState]=useState<ResultState>({key:initialKey,result:initial,error:initial?null:'Records are temporarily unavailable.'});
 const [retry,setRetry]=useState(0);
 const [invalidNotice,setInvalidNotice]=useState(invalid);
 const cache=useRef(new Map<string,CacheEntry>(initial?[[initialKey,{result:initial,at:Date.now()}]]:[]));
 const key=recordsParams(filters);
 const selected=recordCategories.find(c=>c.id===filters.statsType);
 useEffect(()=>{
  const controller=new AbortController();
  const cached=cache.current.get(key);
  if(cached&&Date.now()-cached.at<ttl){setState({key,result:cached.result,error:null});return ()=>controller.abort();}
  setState({key,result:null,error:null});
  void (async()=>{
   try{
    const response=await fetch('/api/records/?'+key,{signal:controller.signal,cache:'no-store'});
    if(!response.ok)throw new Error('Records are temporarily unavailable.');
    const result:PublicRecordsResult=await response.json();
    if(controller.signal.aborted)return;
    if(cache.current.size>=32)cache.current.delete(cache.current.keys().next().value!);
    cache.current.set(key,{result,at:Date.now()});
    setState({key,result,error:null});
   }catch{
    if(!controller.signal.aborted)setState({key,result:null,error:'Unable to load records. Please try again.'});
   }
  })();
  return ()=>controller.abort();
 },[key,retry]);
 useEffect(()=>{
  const restore=()=>{
   const p=parseRecordParams(new URLSearchParams(window.location.search));
   setFilters(p.success?p.data:defaultRecordSelection);
   setInvalidNotice(!p.success);
  };
  window.addEventListener('popstate',restore);
  return ()=>window.removeEventListener('popstate',restore);
 },[]);
 function navigate(next:DatasetInput){
  if(recordsParams(next)===key)return;
  setInvalidNotice(false);
  setFilters(next);
  window.history.pushState(null,'',hrefFor(next));
 }
 function follow(e:MouseEvent<HTMLAnchorElement>,next:DatasetInput){
  if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();navigate(next);
 }
 const current=state.key===key?state.result:null;
 const error=state.key===key?state.error:null;
 const loading=!current&&!error;
 // Keep the latest known availability during a request within the same category and format.
 const sameScope=state.key&&new URLSearchParams(state.key).get('statsType')===filters.statsType&&Number(new URLSearchParams(state.key).get('matchType'))===filters.matchType;
 const selections=current?.selections??(sameScope?state.result?.selections:undefined)??[];
 const dataset=current?.dataset;
 const years=availableFilterValues(selections,filters,'year');
 const teams=availableFilterValues(selections,filters,'team');
 const opponents=availableFilterValues(selections,filters,'opponent');
 const reset={...filters,year:0,team:0,opponent:0};
 const hasFilters=!!(filters.year||filters.team||filters.opponent);
 const teamName=(id:number)=>recordTeams.find(t=>t.id===id)?.label??String(id);
 function changeTeam(field:'team'|'opponent',value:number){
  const other=field==='team'?'opponent':'team';
  navigate({...filters,[field]:value,...(value&&value===filters[other]?{[other]:0}:{})});
 }
 return <main id="main" className={'ipl-page '+styles.page}><h1>Cricket Records</h1><div className={styles.layout}>
 <aside className={styles.menu} aria-label="Record categories">{recordGroups.map(g=><section key={g.label}><h2>{g.label}</h2>{g.items.map(item=>{
  const next={...filters,statsType:item.id};
  return <a key={item.id} href={hrefFor(next)} onClick={e=>follow(e,next)} aria-current={filters.statsType===item.id?'page':undefined}>{item.label}</a>;
 })}</section>)}</aside>
 <section className={styles.content}><h2>{selected?.label}</h2>
 <div className={styles.filters} role="group" aria-label="Record filters">
 <label>Format<select value={filters.matchType} onChange={e=>navigate({...filters,matchType:Number(e.target.value) as DatasetInput['matchType']})}>{recordFormats.map(f=><option key={f.id} value={f.id}>{f.label}</option>)}</select></label>
 <label>Year<select value={filters.year} onChange={e=>navigate({...filters,year:Number(e.target.value)})}><option value={0}>All time</option>{years.filter(y=>y!==0).map(y=><option key={y} value={y}>{y}</option>)}</select></label>
 {(['team','opponent'] as const).map(field=><label key={field}>{field==='team'?'Team':'Opposition'}<select value={filters[field]} onChange={e=>changeTeam(field,Number(e.target.value))}><option value={0}>All</option>{(field==='team'?teams:opponents).filter(id=>id!==0).map(id=><option key={id} value={id}>{teamName(id)}</option>)}</select></label>)}
 {hasFilters&&<button type="button" onClick={()=>navigate(reset)}>Reset filters</button>}
 </div>
 <p className={styles.filterNote}>Filters update automatically. Additional years and teams appear as their records are imported.</p>
 {invalidNotice&&<p role="alert">Invalid filters. Showing the default selection.</p>}
 <div className={styles.results} aria-busy={loading} aria-live="polite">
 {loading?<div className={styles.loading} role="status"><span className={styles.spinner} aria-hidden="true"/>Loading records…</div>:error?<div className={styles.empty} role="alert">{error} <button type="button" onClick={()=>{cache.current.delete(key);setRetry(n=>n+1)}}>Retry</button></div>:dataset?.rows.length?<><div className={styles.tableWrap}><table><thead><tr>{dataset.headers.map((h,i)=><th key={i} scope="col">{h}</th>)}</tr></thead><tbody>{dataset.rows.map((row,i)=><tr key={i}>{row.map((v,j)=><td key={j}>{v??'—'}</td>)}</tr>)}</tbody></table></div><p className={styles.note}>{dataset.rows.length} records · Last synchronized: {dataset.updatedAt.replace('T',' ').slice(0,16)} UTC</p></>:<div className={styles.empty}>Records for this selection have not yet been imported. {hasFilters&&<button type="button" onClick={()=>navigate(reset)}>Show all-time records</button>}</div>}
 </div>
 {!!current?.selections.length&&<div className={styles.note}><h3>Available saved selections</h3><div className={styles.saved}>{current.selections.slice(0,30).map(d=>{
  const next={...filters,year:d.year,team:d.team,opponent:d.opponent};
  return <a key={recordsParams(next)} href={hrefFor(next)} onClick={e=>follow(e,next)} aria-current={recordsParams(next)===key?'page':undefined}>{d.year||'All time'}{d.team?' · '+teamName(d.team):''}{d.opponent?' vs '+teamName(d.opponent):''} ({d.rowCount})</a>;
 })}</div></div>}
 </section></div></main>;
}
