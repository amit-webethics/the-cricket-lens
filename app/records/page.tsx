import Link from 'next/link';
import type {Metadata} from 'next';
import {absoluteUrl} from '../../lib/seo';
import {datasetInput,recordGroups,recordCategories,recordFormats,recordTeams,type DatasetInput} from '../../lib/cricket-records/contract';
import {readRecordDataset,availableRecordSelections,type StoredRecordSummary} from '../../lib/cricket-records/store';
import styles from './records.module.css';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'International Cricket Records | The Cricket Lens',description:'Explore Test, ODI and T20I batting and bowling cricket records by year, team and opposition.',alternates:{canonical:absoluteUrl('/records/')}};
function paramsFor(x:DatasetInput){return new URLSearchParams({statsType:x.statsType,matchType:String(x.matchType),year:String(x.year),team:String(x.team),opponent:String(x.opponent)}).toString();}
export default async function RecordsIndex({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const p=await searchParams;
 const parsed=datasetInput.safeParse({statsType:p.statsType??'mostRuns',matchType:Number(p.matchType??1),year:Number(p.year??0),team:Number(p.team??0),opponent:Number(p.opponent??0)});
 const filters:DatasetInput=parsed.success?parsed.data:{statsType:'mostRuns',matchType:1,year:0,team:0,opponent:0};
 const selected=recordCategories.find(c=>c.id===filters.statsType);
 let data:Awaited<ReturnType<typeof readRecordDataset>>=null;
 let failed=false;
 let available:StoredRecordSummary[]=[];
 // Import enablement controls provider calls, not access to already approved/stored snapshots.
 const publicEnabled=process.env.CRICKET_RECORDS_PUBLIC_ENABLED!=='false';
 if(publicEnabled){
  try{data=await readRecordDataset(filters);}catch{failed=true;console.error('Cricket records database read failed');}
  try{available=await availableRecordSelections(filters.statsType);}catch{console.error('Cricket records availability lookup failed');}
 }
 const headers:string[]=Array.isArray(data?.headers)?data.headers:[];
 const rows:(string|number|null)[][]=Array.isArray(data?.rows)?data.rows:[];
 const currentYear=new Date().getUTCFullYear();
 return <main id="main" className={'ipl-page '+styles.page}><h1>Cricket Records</h1><div className={styles.layout}>
 <aside className={styles.menu} aria-label="Record categories">{recordGroups.map(g=><section key={g.label}><h2>{g.label}</h2>{g.items.map(item=><Link key={item.id} href={'/records/?'+paramsFor({...filters,statsType:item.id})} aria-current={filters.statsType===item.id?'page':undefined}>{item.label}</Link>)}</section>)}</aside>
 <section className={styles.content}><h2>{selected?.label}</h2>
 <form action="/records/" method="get" className={styles.filters}><input type="hidden" name="statsType" value={filters.statsType}/>
 <label>Format<select name="matchType" defaultValue={filters.matchType}>{recordFormats.map(f=><option key={f.id} value={f.id}>{f.label}</option>)}</select></label>
 <label>Year<select name="year" defaultValue={filters.year}><option value={0}>All time</option>{Array.from({length:currentYear-1876},(_,i)=>currentYear-i).map(y=><option key={y}>{y}</option>)}</select></label>
 {(['team','opponent'] as const).map(field=><label key={field}>{field==='team'?'Team':'Opposition'}<select name={field} defaultValue={filters[field]}><option value={0}>All</option>{recordTeams.map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</select></label>)}
 <button type="submit">Apply filters</button></form>
 {!parsed.success&&<p role="alert">Invalid filters. Team and opposition must differ. Showing the default selection.</p>}
 {rows.length?<><div className={styles.tableWrap}><table><thead><tr>{headers.map((h,i)=><th key={i} scope="col">{h}</th>)}</tr></thead><tbody>{rows.map((row,i)=><tr key={i}>{row.map((v,j)=><td key={j}>{v??'—'}</td>)}</tr>)}</tbody></table></div><p className={styles.note}>Last synchronized: {new Date(data!.updated_at).toISOString().replace('T',' ').slice(0,16)} UTC</p></>:<p className={styles.note}>{!publicEnabled||failed?'Records are temporarily unavailable.':'Records for this selection have not yet been imported.'}</p>}
 {available.length>0&&<div className={styles.note}><h3>Available saved selections</h3><div style={{display:'flex',flexWrap:'wrap',gap:12}}>{available.map(d=>{const x:DatasetInput={statsType:d.stats_type,matchType:d.match_type as DatasetInput['matchType'],year:d.record_year,team:d.team_id,opponent:d.opponent_id};return <Link key={paramsFor(x)} href={'/records/?'+paramsFor(x)}>{recordFormats.find(f=>f.id===x.matchType)?.label} · {x.year||'All time'}{x.team?' · '+(recordTeams.find(t=>t.id===x.team)?.label??x.team):''}{x.opponent?' vs '+(recordTeams.find(t=>t.id===x.opponent)?.label??x.opponent):''} ({d.row_count} rows)</Link>})}</div></div>}
 </section></div></main>;
}
