'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {Zap} from 'lucide-react';
export default function QuickPlaySetup({categories}:{categories:{category:string;count:number}[]}){
 const router=useRouter();const [category,setCategory]=useState('Mixed'),[difficulty,setDifficulty]=useState('mixed'),[count,setCount]=useState(10),[time,setTime]=useState(20);
 return <section className="lens-quiz-play" aria-labelledby="quick-play-title"><p className="lens-kicker">NO SIGN-UP · UNRANKED</p><h2 id="quick-play-title"><Zap size={20} aria-hidden="true"/> Rapid-fire Quick Play</h2><p>Choose your topic and time limit, then answer as quickly as you can.</p><form className="lens-register" onSubmit={e=>{e.preventDefault();router.push('/quizzes/quick-play/?'+new URLSearchParams({category,difficulty,count:String(count),time:String(time)}))}}>
 <label>Topic<select value={category} onChange={e=>setCategory(e.target.value)}><option>Mixed</option>{categories.filter(c=>c.category!=='Mixed').map(c=><option key={c.category} value={c.category}>{c.category} ({c.count})</option>)}</select></label>
 <label>Difficulty<select value={difficulty} onChange={e=>setDifficulty(e.target.value)}>{['mixed','easy','medium','hard'].map(d=><option key={d} value={d}>{d[0].toUpperCase()+d.slice(1)}</option>)}</select></label>
 <label>Questions<select value={count} onChange={e=>setCount(Number(e.target.value))}>{[5,10,15,20].map(n=><option key={n} value={n}>{n}</option>)}</select></label>
 <label>Seconds per question<select value={time} onChange={e=>setTime(Number(e.target.value))}>{[10,15,20,30].map(n=><option key={n} value={n}>{n}s</option>)}</select></label>
 <button className="lens-primary" type="submit"><Zap size={17}/> Start Quick Play</button></form></section>
}
