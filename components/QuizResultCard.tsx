'use client';
import {useState} from 'react';
import Link from 'next/link';
import {Trophy,CheckCircle2,XCircle,Clock,Share2} from 'lucide-react';
export default function QuizResultCard({score,total,answered,elapsedMs,sharePath,ranked=false,onAgain,leaderboardPath}:{score:number;total:number;answered:number;elapsedMs:number|null;sharePath:string;ranked?:boolean;onAgain?:()=>void;leaderboardPath?:string}){
 const [notice,setNotice]=useState('');
 const accuracy=total?Math.round(score/total*100):0;
 const title=accuracy===100?'Perfect innings!':accuracy>=80?'Cricket expert!':accuracy>=50?'Good innings!':'Keep practising!';
 async function share(){const url=window.location.origin+sharePath;const text='I scored '+score+'/'+total+' in The Cric Lens cricket quiz. Can you beat my score?';try{if(navigator.share)await navigator.share({title:'The Cric Lens Cricket Quiz',text,url});else{await navigator.clipboard.writeText(text+' '+url);setNotice('Challenge link copied.')}}catch(e){if(!(e instanceof Error&&e.name==='AbortError'))setNotice('Unable to share. Copy the link from your browser.')}}
 return <div className="lens-quiz-result" style={{display:'grid',gap:20}}>
 <div style={{textAlign:'center'}}><Trophy size={42} aria-hidden="true" style={{margin:'0 auto',color:'#d97706'}}/><p className="lens-kicker">{ranked?'RANKED CHALLENGE':'RAPID FIRE · QUICK PLAY'}</p><h2>{title}</h2><div style={{fontSize:'clamp(2.8rem,8vw,4rem)',lineHeight:1,fontWeight:800,fontVariantNumeric:'tabular-nums'}}>{score}<span style={{fontSize:'0.5em',opacity:0.65}}>/{total}</span></div><p>{accuracy}% accuracy</p></div>
 <progress value={score} max={total} aria-label="Score"/>
 <div style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:10}}>
 {[{label:'Correct',value:score,Icon:CheckCircle2,color:'#16a34a'},{label:'Incorrect',value:Math.max(0,answered-score),Icon:XCircle,color:'#dc2626'},{label:'Unanswered',value:Math.max(0,total-answered),Icon:Clock,color:'currentColor'},{label:'Time taken',value:elapsedMs===null?'—':(elapsedMs/1000).toFixed(1)+'s',Icon:Clock,color:'currentColor'}].map(({label,value,Icon,color})=><div key={label} style={{padding:12,border:'1px solid currentColor',borderRadius:10,textAlign:'center'}}><Icon size={18} style={{color,margin:'0 auto'}} aria-hidden="true"/><strong style={{display:'block',fontSize:'1.35rem'}}>{value}</strong><small>{label}</small></div>)}
 </div>
 <div className="lens-actions"><button type="button" className="lens-primary" onClick={()=>void share()}><Share2 size={17}/> Share result</button>{onAgain?<button type="button" className="lens-secondary" onClick={onAgain}>Play again</button>:<Link className="lens-secondary" href="/quizzes/">Try another quiz</Link>}{leaderboardPath&&<Link className="lens-secondary" href={leaderboardPath}>View leaderboard</Link>}</div>
 {notice&&<p role="status">{notice}</p>}<p>{ranked?'Your ranked result has been recorded.':'Practice results are not included in the public leaderboard.'}</p>
 </div>
}
