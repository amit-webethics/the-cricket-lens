'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {ArrowRight,LockKeyhole,UserRound,Timer,Share2} from 'lucide-react';
import Leaderboard from './Leaderboard';
import {QUIZ_DURATION_SECONDS} from '../lib/quiz-timing';
type PublicQuestion={id:string;prompt:string;options:string[]};
type View={token?:string;slug:string;period:string;total:number;answered:number;score:number|null;questions:PublicQuestion[];finished:boolean;remainingMs:number;elapsedMs:number|null;durationSeconds:number};
type Pending={index:number;choice:number};
async function request(input:unknown):Promise<View>{const response=await fetch('/api/quizzes/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input),cache:'no-store',signal:AbortSignal.timeout(10000)});const data=await response.json();if(!response.ok)throw new Error(data.error||'Quiz request failed');return data}
export default function QuizPlayer({slug,date,durationSeconds=QUIZ_DURATION_SECONDS}:{slug:string;date?:string;durationSeconds?:number}){
 const key='criclens-ranked-v1:'+slug+':'+(date||'all-time');
 const [view,setView]=useState<View|null>(null);const [name,setName]=useState('');const [email,setEmail]=useState('');const [consent,setConsent]=useState(false);const [busy,setBusy]=useState(false);const [loading,setLoading]=useState(true);const [error,setError]=useState('');
 const [cursor,setCursor]=useState(0);const [seconds,setSeconds]=useState(durationSeconds);const [deadline,setDeadline]=useState(0);
 const token=useRef(''),cursorRef=useRef(0),pending=useRef<Pending[]>([]),running=useRef(false),finishRequested=useRef(false),finished=useRef(false),deadlineRef=useRef(0);
 const heading=useRef<HTMLHeadingElement>(null);
 function syncClock(result:View){const next=Date.now()+result.remainingMs;deadlineRef.current=next;setDeadline(next);setSeconds(Math.ceil(result.remainingMs/1000))}
 function initialize(result:View,saved:string){token.current=saved;cursorRef.current=result.answered;setCursor(result.answered);finished.current=result.finished;setView(result);syncClock(result)}
 useEffect(()=>{let active=true;async function restore(){try{const saved=localStorage.getItem(key);if(saved){const result=await request({action:'resume',token:saved});if(active&&result.slug===slug&&result.period===(date||'all-time'))initialize(result,saved)}}catch(e){if(active)setError(e instanceof Error?e.message:'Unable to resume')}finally{if(active)setLoading(false)}}void restore();return()=>{active=false}},[key,slug,date]);
 async function start(e:React.FormEvent){e.preventDefault();if(busy||!consent)return;setBusy(true);setError('');try{const result=await request({action:'start',slug,name,email,consent});if(!result.token)throw new Error('Missing quiz session');try{localStorage.setItem(key,result.token)}catch{}initialize(result,result.token);setName('');setEmail('')}catch(e){setError(e instanceof Error?e.message:'Unable to start')}finally{setBusy(false)}}
 async function flush(){
  if(running.current||finished.current||!token.current)return;
  running.current=true;setError('');
  try{
   while(pending.current.length&&!finished.current){
    const item=pending.current[0];const result=await request({action:'answer',token:token.current,...item});
    pending.current.shift();setView(result);finished.current=result.finished;
   }
   if(finishRequested.current&&!finished.current){
    const result=await request({action:'finish',token:token.current});setView(result);finished.current=result.finished;
    if(!result.finished){finishRequested.current=false;syncClock(result)}
   }
   if(finished.current){pending.current=[];finishRequested.current=false}
  }catch(e){setError(e instanceof Error?e.message:'Unable to save answers. Retry to reconnect.')}
  finally{running.current=false}
 }
 useEffect(()=>{
  if(!deadline||view?.finished)return;
  function tick(){const left=Math.max(0,deadline-Date.now());setSeconds(Math.ceil(left/1000));if(left===0&&!finishRequested.current&&!finished.current){finishRequested.current=true;void flush()}}
  tick();const interval=window.setInterval(tick,150);return()=>window.clearInterval(interval);
 },[deadline,view?.finished]);
 useEffect(()=>{if(cursor>0)heading.current?.focus()},[cursor]);
 function choose(choice:number,index:number){
  if(!view||finished.current||index!==cursorRef.current||index>=view.total||Date.now()>=deadlineRef.current)return;
  pending.current.push({index,choice});cursorRef.current=index+1;setCursor(index+1);void flush();
 }
 if(loading)return <section className="lens-quiz-play lens-quiz-loading"><p role="status">Opening quiz…</p></section>;
 if(!view)return <section className="lens-quiz-play lens-quiz-registration" aria-labelledby="quiz-register-title"><div className="lens-register-heading"><span className="lens-register-icon"><UserRound size={23} aria-hidden="true"/></span><div><span className="lens-kicker">FREE TO PLAY</span><h2 id="quiz-register-title">Enter your details to play</h2></div></div><p className="lens-register-intro">Join the leaderboard with your name and email. No password or account required.</p>{error&&<p role="alert">{error}</p>}<form className="lens-register" onSubmit={start}><label>Display name<input required autoComplete="nickname" placeholder="Enter your display name" minLength={2} maxLength={60} value={name} onChange={e=>setName(e.target.value)} disabled={busy}/></label><label>Email address<input required type="email" autoComplete="email" placeholder="Enter your email address" maxLength={254} value={email} onChange={e=>setEmail(e.target.value)} disabled={busy}/></label><label className="lens-consent"><input type="checkbox" required checked={consent} onChange={e=>setConsent(e.target.checked)} disabled={busy}/><span>I agree to display my name and score on the public leaderboard and have read the <Link className="lens-link" href="/privacy/">privacy policy</Link>.</span></label><button className="lens-primary" disabled={busy||!consent}>{busy?'Starting…':'Start quiz'} <ArrowRight size={17} aria-hidden="true"/></button></form><p className="lens-register-privacy"><LockKeyhole size={15} aria-hidden="true"/> Your email address is never displayed publicly.</p></section>;
 async function share(){const url=window.location.origin+'/quizzes/'+encodeURIComponent(slug)+'/';const text='I scored '+view?.score+'/'+view?.total+' on The Cric Lens cricket quiz. Can you beat my score?';try{if(navigator.share)await navigator.share({title:'The Cric Lens quiz',text,url});else{await navigator.clipboard.writeText(text+' '+url);setError('Challenge link copied.')}}catch(e){if(!(e instanceof Error&&e.name==='AbortError'))setError('Unable to share. Copy the quiz URL from your browser.')}}
 if(view.finished)return <section className="lens-quiz-play"><h2 ref={heading} tabIndex={-1}>Your result: {view.score} / {view.total}</h2>{view.elapsedMs!==null&&<p>Time taken: {(view.elapsedMs/1000).toFixed(1)} seconds · {view.answered} answered</p>}<p>Your ranked result has been recorded.</p><div className="lens-actions"><Link className="lens-primary" href={'/quizzes/leaderboard/?quiz='+encodeURIComponent(slug)}>View leaderboard</Link><Link className="lens-secondary" href="/quizzes/">Try another quiz</Link><button type="button" className="lens-secondary" onClick={()=>void share()}><Share2 size={16}/> Share result</button></div>{error&&<p role="status">{error}</p>}<Leaderboard slug={slug}/></section>;
 const question=view.questions[cursor];
 return <section className="lens-quiz-play" aria-labelledby="question-heading"><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12}}><p role="status">Question {Math.min(cursor+1,view.total)} of {view.total}</p><strong style={{display:'flex',gap:6,alignItems:'center',fontVariantNumeric:'tabular-nums',color:seconds<=10?'#dc2626':undefined}} aria-label="Seconds remaining"><Timer size={20} aria-hidden="true"/>{seconds}s</strong></div><progress value={cursor} max={view.total} aria-label="Quiz progress"/>{question&&seconds>0?<><h2 ref={heading} tabIndex={-1} id="question-heading">{question.prompt}</h2><div className="lens-answers">{question.options.map((option,i)=><button key={question.id+':'+i} type="button" className="lens-secondary" style={{textAlign:'left',width:'100%',justifyContent:'flex-start',minHeight:48}} onClick={()=>choose(i,cursor)}>{option}</button>)}</div><p>Select an answer to continue automatically.</p></>:<h2 id="question-heading" role="status">Submitting your results…</h2>}{error&&<div role="alert"><p>{error}</p><button type="button" className="lens-secondary" onClick={()=>void flush()}>Retry saving</button></div>}</section>
}
