'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {ArrowRight,ChevronDown,Clock,Layers3,ListChecks,Zap} from 'lucide-react';

export default function QuickPlaySetup({categories}:{categories:{category:string;count:number}[]}){
 const router=useRouter();
 const [category,setCategory]=useState('Mixed'),[difficulty,setDifficulty]=useState('mixed'),[count,setCount]=useState(10),[time,setTime]=useState(20);
 const totalSeconds=count*time;
 const duration=[Math.floor(totalSeconds/60)?Math.floor(totalSeconds/60)+'m':'',totalSeconds%60?totalSeconds%60+'s':''].filter(Boolean).join(' ');
 const topics=categories.filter(c=>c.category!=='Mixed');
 return <section className="lens-quick-setup" aria-labelledby="quick-play-title">
  <header className="lens-quick-heading">
   <span className="lens-quick-mark"><Zap size={25} aria-hidden="true"/></span>
   <div className="lens-quick-heading-copy">
    <p className="lens-kicker">QUICK PLAY · NO SIGN-UP</p>
    <h2 id="quick-play-title">Rapid-fire cricket quiz</h2>
    <p>Pick your topic, set the pace and test your cricket knowledge.</p>
   </div>
   <span className="lens-quick-mode">Unranked practice</span>
  </header>
  <form className="lens-quick-form" onSubmit={e=>{e.preventDefault();router.push('/quizzes/quick-play/?'+new URLSearchParams({category,difficulty,count:String(count),time:String(time)}))}}>
   <div className="lens-quick-fields">
    <div className="lens-quick-field">
     <label htmlFor="quick-topic"><Layers3 size={16} aria-hidden="true"/> Topic</label>
     <div className="lens-quick-select">
      <select id="quick-topic" value={category} onChange={e=>setCategory(e.target.value)}>
       <option value="Mixed">Mixed — all topics</option>
       {topics.map(c=><option key={c.category} value={c.category}>{c.category} ({c.count})</option>)}
      </select>
      <ChevronDown size={17} aria-hidden="true"/>
     </div>
    </div>
    <fieldset className="lens-quick-field">
     <legend>Difficulty</legend>
     <div className="lens-quick-options">{['mixed','easy','medium','hard'].map(d=><label className="lens-quick-option" key={d}>
      <input type="radio" name="quick-difficulty" value={d} checked={difficulty===d} onChange={()=>setDifficulty(d)}/>
      <span>{d[0].toUpperCase()+d.slice(1)}</span>
     </label>)}</div>
    </fieldset>
    <fieldset className="lens-quick-field">
     <legend><ListChecks size={16} aria-hidden="true"/> Questions</legend>
     <div className="lens-quick-options">{[5,10,15,20].map(n=><label className="lens-quick-option" key={n}>
      <input type="radio" name="quick-count" value={n} checked={count===n} onChange={()=>setCount(n)}/>
      <span>{n}</span>
     </label>)}</div>
    </fieldset>
    <fieldset className="lens-quick-field">
     <legend><Clock size={16} aria-hidden="true"/> Time per question</legend>
     <div className="lens-quick-options">{[10,15,20,30].map(n=><label className="lens-quick-option" key={n}>
      <input type="radio" name="quick-time" value={n} checked={time===n} onChange={()=>setTime(n)}/>
      <span>{n}s</span>
     </label>)}</div>
    </fieldset>
   </div>
   <footer className="lens-quick-footer">
    <div className="lens-quick-summary">
     <Clock size={19} aria-hidden="true"/>
     <div><strong>{count} questions · {time}s each</strong><span>Up to {duration} · Play without an account</span></div>
    </div>
    <button className="lens-primary lens-quick-start" type="submit"><Zap size={18} aria-hidden="true"/> Start Quick Play <ArrowRight size={18} aria-hidden="true"/></button>
   </footer>
  </form>
 </section>
}
