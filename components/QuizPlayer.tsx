'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {ArrowRight,LockKeyhole,UserRound,Timer} from 'lucide-react';
import Leaderboard from './Leaderboard';
import QuizResultCard from './QuizResultCard';
import {nextQuizStreak} from '../lib/quiz-growth-streak';
import {quizEvent} from '../lib/quiz-analytics';
import {QUIZ_DURATION_SECONDS} from '../lib/quiz-timing';
type PublicQuestion={id:string;prompt:string;options:string[]};
type View={guest:boolean;token?:string;slug:string;period:string;total:number;answered:number;score:number|null;questions:PublicQuestion[];finished:boolean;remainingMs:number;elapsedMs:number|null;durationSeconds:number};
type Pending={index:number;choice:number};
async function request(input:unknown):Promise<View>{const response=await fetch('/api/quizzes/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input),cache:'no-store',signal:AbortSignal.timeout(10000)});const data=await response.json();if(!response.ok)throw new Error(data.error||'Quiz request failed');return data}
export default function QuizPlayer({slug,date,durationSeconds=QUIZ_DURATION_SECONDS}:{slug:string;date?:string;durationSeconds?:number}){
 const key='criclens-ranked-v1:'+slug+':'+(date||'all-time');
 const [streak,setStreak]=useState(0);const [showRegistration,setShowRegistration]=useState(false);const [view,setView]=useState<View|null>(null);const [name,setName]=useState('');const [email,setEmail]=useState('');const [consent,setConsent]=useState(false);const [busy,setBusy]=useState(false);const [loading,setLoading]=useState(true);const [error,setError]=useState('');
 const [cursor,setCursor]=useState(0);const [seconds,setSeconds]=useState(durationSeconds);const [deadline,setDeadline]=useState(0);
 const token=useRef(''),cursorRef=useRef(0),pending=useRef<Pending[]>([]),running=useRef(false),finishRequested=useRef(false),finished=useRef(false),deadlineRef=useRef(0);
 const heading=useRef<HTMLHeadingElement>(null);
 function syncClock(result:View){const next=Date.now()+result.remainingMs;deadlineRef.current=next;setDeadline(next);setSeconds(Math.ceil(result.remainingMs/1000))}
 function initialize(result:View,saved:string){token.current=saved;cursorRef.current=result.answered;setCursor(result.answered);finished.current=result.finished;setView(result);syncClock(result)}
 useEffect(()=>{let active=true;async function restore(){try{const saved=localStorage.getItem(key);if(saved){const result=await request({action:'resume',token:saved});if(active&&result.slug===slug&&result.period===(date||'all-time'))initialize(result,saved)}}catch(e){if(active)setError(e instanceof Error?e.message:'Unable to resume')}finally{if(active)setLoading(false)}}void restore();return()=>{active=false}},[key,slug,date]);
 async function start(ranked=false){if(busy||(ranked&&!consent))return;setBusy(true);setError('');try{const result=await request(ranked?{action:'start',slug,name,email,consent}:{action:'guest-start',slug});if(!result.token)throw new Error('Missing quiz session');try{localStorage.setItem(key,result.token)}catch{}initialize(result,result.token);quizEvent('quiz_start',slug,{mode:ranked?'ranked':'guest'});setName('');setEmail('')}catch(e){setError(e instanceof Error?e.message:'Unable to start')}finally{setBusy(false)}}
 async function claim(e:React.FormEvent){e.preventDefault();if(busy||!consent||!token.current)return;setBusy(true);setError('');try{const result=await request({action:'claim',token:token.current,name,email,consent});setView(result);if(!result.guest){quizEvent('quiz_leaderboard_join',slug);setName('');setEmail('');setConsent(false)}}catch(e){setError(e instanceof Error?e.message:'Unable to join leaderboard')}finally{setBusy(false)}}
 useEffect(()=>{if(!view?.finished||!token.current)return;if(slug==='daily'&&date){try{const stored=localStorage.getItem('criclens-daily-streak');const next=nextQuizStreak(stored?JSON.parse(stored):null,date);localStorage.setItem('criclens-daily-streak',JSON.stringify(next));setStreak(next.count)}catch{}}try{const eventKey=key+':completed';if(localStorage.getItem(eventKey)===token.current)return;localStorage.setItem(eventKey,token.current)}catch{}quizEvent('quiz_complete',slug,{score:view.score??0,total:view.total,mode:view.guest?'guest':'ranked'})},[view?.finished,key,slug]);
 async function flush(){
  if(running.current||finished.current||!token.current)return;
  running.current=true;setError('');
  try{
   while(pending.current.length&&!finished.current){
    const items=pending.current.slice(0,20);const result=await request({action:'batch',token:token.current,answers:items});
    pending.current.splice(0,items.length);setView(result);finished.current=result.finished;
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
 const registration=(onSubmit:(e:React.FormEvent)=>void,label:string)=><form className="lens-register" onSubmit={onSubmit}><label>Display name<input required autoComplete="nickname" placeholder="Your display name" minLength={2} maxLength={60} value={name} onChange={e=>setName(e.target.value)} disabled={busy}/></label><label>Email address<input required type="email" autoComplete="email" placeholder="Your email address" maxLength={254} value={email} onChange={e=>setEmail(e.target.value)} disabled={busy}/></label><label className="lens-consent"><input type="checkbox" required checked={consent} onChange={e=>setConsent(e.target.checked)} disabled={busy}/><span>I agree to display my name and score on the public leaderboard and have read the <Link className="lens-link" href="/privacy/">privacy policy</Link>.</span></label><button className="lens-primary" disabled={busy||!consent}>{busy?'Saving…':label} <ArrowRight size={17} aria-hidden="true"/></button></form>;
 if(!view)return <section className="lens-quiz-play lens-quiz-registration" aria-labelledby="quiz-register-title"><div className="lens-register-heading"><span className="lens-register-icon"><Timer size={23} aria-hidden="true"/></span><div><span className="lens-kicker">FREE TO PLAY</span><h2 id="quiz-register-title">Ready for the challenge?</h2></div></div><p className="lens-register-intro">Start immediately. You can choose to join the leaderboard after seeing your score.</p>{error&&<p role="alert">{error}</p>}<button type="button" className="lens-primary lens-quiz-start-action" disabled={busy} onClick={()=>void start()}>{busy?'Starting…':'Play now — no sign-up'} <ArrowRight size={17}/></button><button type="button" className="lens-secondary lens-quiz-start-action" onClick={()=>setShowRegistration(v=>!v)} disabled={busy}><UserRound size={17}/>{showRegistration?'Hide ranked entry':'Enter ranked details first'}</button>{showRegistration&&registration(e=>{e.preventDefault();void start(true)},'Start ranked quiz')}<p className="lens-register-privacy"><LockKeyhole size={15} aria-hidden="true"/> Your email is never displayed publicly.</p></section>;
 if(view.finished)return <section className="lens-quiz-play"><QuizResultCard score={view.score??0} total={view.total} answered={view.answered} elapsedMs={view.elapsedMs} ranked={!view.guest} guest={view.guest} sharePath={'/quizzes/'+encodeURIComponent(slug)+'/'} leaderboardPath={'/quizzes/leaderboard/?quiz='+encodeURIComponent(slug)}/>{streak>0&&<p className="lens-quiz-streak" role="status">🔥 {streak} day{streak===1?'':'s'} playing the daily challenge on this device. Come back tomorrow!</p>}{view.guest&&<div className="lens-quiz-claim"><h3>Join the leaderboard</h3><p>Save this score to the public rankings. One ranked result per email{date?' per day':''}.</p>{error&&<p role="alert">{error}</p>}{registration(claim,'Join leaderboard')}</div>}<Leaderboard key={view.guest?'guest':'ranked'} slug={slug}/></section>;
 const question=view.questions[cursor];
 return <section className="lens-quiz-play" aria-labelledby="question-heading"><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12}}><p role="status">Question {Math.min(cursor+1,view.total)} of {view.total}</p><strong style={{display:'flex',gap:6,alignItems:'center',fontVariantNumeric:'tabular-nums',color:seconds<=10?'#dc2626':undefined}} aria-label="Seconds remaining"><Timer size={20} aria-hidden="true"/>{seconds}s</strong></div><progress value={cursor} max={view.total} aria-label="Quiz progress"/>{question&&seconds>0?<><h2 ref={heading} tabIndex={-1} id="question-heading">{question.prompt}</h2><div className="lens-answers">{question.options.map((option,i)=><button key={question.id+':'+i} type="button" className="lens-secondary" style={{textAlign:'left',width:'100%',justifyContent:'flex-start',minHeight:48}} onClick={()=>choose(i,cursor)}>{option}</button>)}</div><p>Select an answer to continue automatically.</p></>:<h2 id="question-heading" role="status">Submitting your results…</h2>}{error&&<div role="alert"><p>{error}</p><button type="button" className="lens-secondary" onClick={()=>void flush()}>Retry saving</button></div>}</section>
}
