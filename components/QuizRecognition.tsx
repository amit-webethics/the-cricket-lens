'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {Award,CalendarDays,Globe2,Trophy,ArrowRight} from 'lucide-react';
import type {ChampionRow,CountryRanking} from '../lib/quiz-recognition';

function useRankings<T>(slug:string){
 const [rows,setRows]=useState<T[]|null>(null),[error,setError]=useState(false),[retry,setRetry]=useState(0);
 useEffect(()=>{const controller=new AbortController();setRows(null);setError(false);
  fetch('/api/quizzes/?quiz='+encodeURIComponent(slug),{cache:'no-store',signal:controller.signal})
   .then(async r=>{if(!r.ok)throw new Error('Unavailable');return r.json() as Promise<{rows:T[]}>})
   .then(data=>{if(!controller.signal.aborted)setRows(data.rows)})
   .catch(()=>{if(!controller.signal.aborted)setError(true)});
  return ()=>controller.abort()
 },[slug,retry]);
 return {rows,error,reload:()=>setRetry(v=>v+1)}
}
function dateLabel(day:string){
 return new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(day+'T00:00:00Z'));
}
function periodLabel(row:ChampionRow){
 return row.kind==='daily'?dateLabel(row.period_start):dateLabel(row.period_start)+' – '+dateLabel(row.period_end);
}
function countryLabel(code:string){try{return new Intl.DisplayNames(['en'],{type:'region'}).of(code)||code}catch{return code}}
function Loading({error,reload}:{error:boolean;reload:()=>void}){
 return <div className="lens-rank-empty">{error?<><p role="alert">Rankings temporarily unavailable.</p><button className="lens-secondary" type="button" onClick={reload}>Try again</button></>:<p role="status">Loading rankings…</p>}</div>
}
function ChampionBadge({kind,record}:{kind:'daily'|'weekly';record?:ChampionRow}){
 const Icon=kind==='daily'?Award:Trophy;
 return <article className={'lens-champion-badge '+kind}>
  <span className="lens-champion-medal"><Icon size={31} aria-hidden="true"/></span>
  <div className="lens-champion-copy"><h3>{kind==='daily'?'Daily champion':'Weekly champion'}</h3>
  {record?<><strong className="lens-champion-name">{record.display_name}</strong><span>{periodLabel(record)} · IST</span><p><strong>{record.score}/{record.total}</strong> points {record.elapsed_ms!=null?' · '+(record.elapsed_ms/1000).toFixed(1)+'s':''}</p></>:<><strong className="lens-champion-name">Not awarded yet</strong><span>Waiting for a completed ranked challenge.</span></>}
  </div>
 </article>
}
export function ChampionRankings(){
 const {rows,error,reload}=useRankings<ChampionRow>('champions');
 const daily=rows?.filter(r=>r.kind==='daily')||[],weekly=rows?.filter(r=>r.kind==='weekly')||[];
 return <section className="lens-leaderboard lens-rank-expanded lens-recognition-panel" aria-labelledby="champion-title">
  <div className="lens-rank-table-heading"><span className="lens-rank-heading-icon"><Trophy size={25} aria-hidden="true"/></span><div><h2 id="champion-title">Cricket champions</h2><p>Badges awarded after the daily or weekly challenge closes.</p></div></div>
  {!rows?<Loading error={error} reload={reload}/>:<>
   <div className="lens-champion-grid"><ChampionBadge kind="daily" record={daily[0]}/><ChampionBadge kind="weekly" record={weekly[0]}/></div>
   <div className="lens-champion-current"><Link className="lens-primary" href="/quizzes/daily/">Play today's challenge <ArrowRight size={16}/></Link><Link className="lens-secondary" href="/quizzes/leaderboard/?quiz=daily"><CalendarDays size={16}/> Today's rankings</Link><Link className="lens-secondary" href="/quizzes/leaderboard/?quiz=weekly"><Trophy size={16}/> This week's rankings</Link></div>
   {(daily.length>1||weekly.length>1)&&<details className="lens-champion-history"><summary>Recent champion history</summary><div className="lens-rank-scroll"><table aria-label="Recent champions"><thead><tr><th scope="col">Badge</th><th scope="col">Period (IST)</th><th scope="col">Player</th><th scope="col">Points</th></tr></thead><tbody>{[...daily.slice(1),...weekly.slice(1)].map(row=><tr key={row.kind+row.period_start}><td>{row.kind==='daily'?'Daily':'Weekly'}</td><td>{periodLabel(row)}</td><td className="lens-rank-player">{row.display_name}</td><td>{row.score}/{row.total}</td></tr>)}</tbody></table></div></details>}
  </>}
  <p className="lens-rank-footnote">Daily: highest score, fastest time. Weekly: total correct answers across daily challenges, Monday–Sunday IST. Ties follow the existing ranking rules. Only public results with positive winning scores qualify. Badges are for fun.</p>
 </section>
}
export function CountryRankings(){
 const {rows,error,reload}=useRankings<CountryRanking>('countries');
 const [selected,setSelected]=useState('');
 const country=rows?.find(row=>row.country_code===selected)||rows?.[0];
 const countryOptions=[...(rows||[])].sort((a,b)=>countryLabel(a.country_code).localeCompare(countryLabel(b.country_code)));
 return <section className="lens-leaderboard lens-rank-expanded lens-recognition-panel" aria-labelledby="country-title">
  <div className="lens-rank-table-heading"><span className="lens-rank-heading-icon"><Globe2 size={25} aria-hidden="true"/></span><div><h2 id="country-title">Country leaderboard</h2><p>All-time points from players who opt in to country rankings.</p></div></div>
  {!rows?<Loading error={error} reload={reload}/>:!rows.length?<div className="lens-rank-empty"><Globe2 size={38} aria-hidden="true"/><h3>No country rankings yet</h3><p>Finish a quiz and opt in to country rankings to represent your country.</p><Link className="lens-primary" href="/quizzes/">Choose a quiz <ArrowRight size={16}/></Link></div>:<>
   <div className="lens-rank-scroll"><table aria-label="Country rankings"><thead><tr><th scope="col">Rank</th><th scope="col">Country</th><th scope="col">Players</th><th scope="col">Points</th></tr></thead><tbody>{rows.map(row=><tr key={row.country_code}><td><span className={'lens-rank-number rank-'+row.rank}>{row.rank}</span></td><td><button className="lens-country-link" type="button" onClick={()=>setSelected(row.country_code)} aria-pressed={country?.country_code===row.country_code}>{countryLabel(row.country_code)}</button></td><td>{row.players}</td><td className="lens-rank-score"><strong>{row.score}</strong><span>/{row.total}</span></td></tr>)}</tbody></table></div>
   {country&&<><div className="lens-quiz-rank-filter lens-country-picker"><label htmlFor="rank-country">Top players by country</label><select id="rank-country" value={country.country_code} onChange={e=>setSelected(e.target.value)}>{countryOptions.map(row=><option key={row.country_code} value={row.country_code}>{countryLabel(row.country_code)}</option>)}</select></div><div className="lens-rank-scroll"><table aria-label={'Top players in '+countryLabel(country.country_code)}><thead><tr><th scope="col">Rank</th><th scope="col">Player</th><th scope="col">Rounds</th><th scope="col">Points</th></tr></thead><tbody>{country.rows.map(row=><tr key={row.rank}><td><span className={'lens-rank-number rank-'+row.rank}>{row.rank}</span></td><td className="lens-rank-player">{row.display_name}</td><td>{row.quizzes_played}</td><td className="lens-rank-score"><strong>{row.score}</strong><span>/{row.total}</span></td></tr>)}</tbody></table></div></>}
  </>}
  <p className="lens-rank-footnote">Country is approximate and may vary by network. Only completed public results with explicit country consent count; earlier private location records are excluded. Countries are ranked by total points, not population or average score.</p>
 </section>
}
