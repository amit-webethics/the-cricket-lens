'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
type Ranking={period:string;title:string;rows:{rank:number;display_name:string;score:number}[]};
export default function Leaderboard({slug='daily',compact=false}:{slug?:string;compact?:boolean}){
 const [data,setData]=useState<Ranking|null>(null);const [error,setError]=useState(false);
 useEffect(()=>{const controller=new AbortController();setData(null);setError(false);fetch('/api/quizzes/?quiz='+encodeURIComponent(slug),{cache:'no-store',signal:controller.signal}).then(async r=>{if(!r.ok)throw Error('Unavailable');return r.json()}).then(setData).catch(()=>{if(!controller.signal.aborted)setError(true)});return()=>controller.abort()},[slug]);
 return <div className="lens-leaderboard"><h3>{data?.title||'Quiz leaderboard'}</h3>{data&&<p className="lens-kicker">{data.period==='all-time'?'All-time rankings':data.period+' · IST'} · Score, then earliest completion</p>}{error?<p>Leaderboard temporarily unavailable.</p>:!data?<p role="status">Loading leaderboard…</p>:data.rows.length?<div className="lens-rank-scroll"><table><thead><tr><th scope="col">Rank</th><th scope="col">Player</th><th scope="col">Score</th></tr></thead><tbody>{data.rows.slice(0,compact?5:10).map(row=><tr key={row.rank}><td>{row.rank}</td><td>{row.display_name}</td><td>{row.score}/10</td></tr>)}</tbody></table></div>:<p>No completed ranked attempts yet. Be the first to play!</p>}{compact&&<Link className="lens-link" href="/quizzes/leaderboard/">View all leaderboards →</Link>}</div>
}
