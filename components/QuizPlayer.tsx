'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {ArrowRight,Timer,Trophy} from 'lucide-react';
import QuizResultCard from './QuizResultCard';
import {nextQuizStreak} from '../lib/quiz-growth-streak';
import {quizEvent} from '../lib/quiz-analytics';
import {QUIZ_DURATION_SECONDS} from '../lib/quiz-timing';
import {getOrCreatePlayerId,PLAYER_NAME_KEY} from '../lib/quiz-player-identity';
type PublicQuestion={id:string;prompt:string;options:string[]};
type View={guest:boolean;token?:string;slug:string;period:string;total:number;answered:number;score:number|null;questions:PublicQuestion[];finished:boolean;remainingMs:number;elapsedMs:number|null;durationSeconds:number};
type Pending={index:number;choice:number};
async function request(input:unknown):Promise<View>{const response=await fetch('/api/quizzes/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input),cache:'no-store',signal:AbortSignal.timeout(10000)});const data=await response.json();if(!response.ok)throw new Error(data.error||'Quiz request failed');return data}
export default function QuizPlayer({slug,quizTitle,date,durationSeconds=QUIZ_DURATION_SECONDS}:{slug:string;quizTitle?:string;date?:string;durationSeconds?:number}){
 const key='criclens-ranked-v1:'+slug+':'+(date||'all-time');
 const [streak,setStreak]=useState(0);const [view,setView]=useState<View|null>(null);const [name,setName]=useState('');const [consent,setConsent]=useState(false);const [shareCountry,setShareCountry]=useState(false);const [busy,setBusy]=useState(false);const [loading,setLoading]=useState(true);const [error,setError]=useState('');
 const [cursor,setCursor]=useState(0);const [seconds,setSeconds]=useState(durationSeconds);const [deadline,setDeadline]=useState(0);
 const token=useRef(''),cursorRef=useRef(0),pending=useRef<Pending[]>([]),running=useRef(false),finishRequested=useRef(false),finished=useRef(false),deadlineRef=useRef(0);
 const heading=useRef<HTMLHeadingElement>(null);
 function syncClock(result:View){const next=Date.now()+result.remainingMs;deadlineRef.current=next;setDeadline(next);setSeconds(Math.ceil(result.remainingMs/1000))}
 function initialize(result:View,saved:string){token.current=saved;cursorRef.current=result.answered;setCursor(result.answered);finished.current=result.finished;setView(result);syncClock(result)}
 useEffect(()=>{let active=true;async function restore(){try{setName(localStorage.getItem(PLAYER_NAME_KEY)||'');const saved=localStorage.getItem(key);if(saved){const result=await request({action:'resume',token:saved});if(active&&result.slug===slug&&result.period===(date||'all-time'))initialize(result,saved)}}catch(e){if(active)setError(e instanceof Error?e.message:'Unable to resume')}finally{if(active)setLoading(false)}}void restore();return()=>{active=false}},[key,slug,date]);
 async function start(){if(busy)return;setBusy(true);setError('');try{const result=await request({action:'guest-start',slug});if(!result.token)throw new Error('Missing quiz session');try{localStorage.setItem(key,result.token)}catch{}initialize(result,result.token);quizEvent('quiz_start',slug,{mode:'guest'})}catch(e){setError(e instanceof Error?e.message:'Unable to start')}finally{setBusy(false)}}
 async function claim(e:React.FormEvent){e.preventDefault();if(busy||!consent||!token.current)return;setBusy(true);setError('');try{
  let playerId:string;try{playerId=getOrCreatePlayerId(localStorage,()=>crypto.getRandomValues(new Uint8Array(32)))}catch{throw new Error('Enable browser storage to join the overall leaderboard. You can still play privately.')}
  const result=await request({action:'claim-player',token:token.current,name,playerId,consent,shareCountry});setView(result);
  if(!result.guest){try{localStorage.setItem(PLAYER_NAME_KEY,name.trim())}catch{}quizEvent('quiz_leaderboard_join',slug);setConsent(false);setShareCountry(false)}
 }catch(e){setError(e instanceof Error?e.message:'Unable to join leaderboard')}finally{setBusy(false)}}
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
 const rankingLink='/quizzes/leaderboard/?quiz='+encodeURIComponent(slug);
 if(!view)return <section className="lens-quiz-play lens-quiz-registration" aria-labelledby="quiz-register-title">
  <h2 id="quiz-register-title">Ready to play?</h2>
  <ul className="lens-quiz-rules"><li><Timer size={18} aria-hidden="true"/><span>Choose an answer to move straight to the next question. Beat the timer!</span></li><li><Trophy size={18} aria-hidden="true"/><span>Play without signing up. Add your name to the leaderboard after finishing.</span></li></ul>
  {error&&<p className="lens-quiz-error" role="alert">{error}</p>}
  <div className="lens-actions lens-quiz-start-actions"><button type="button" className="lens-primary" disabled={busy} onClick={()=>void start()}>{busy?'Starting…':'Play quiz'} <ArrowRight size={19} aria-hidden="true"/></button><Link className="lens-secondary" href={rankingLink}><Trophy size={18} aria-hidden="true"/> Leaderboard</Link></div>
  <p className="lens-quiz-privacy">Completed scores, approximate country and IP are recorded privately. IP is kept for 90 days. <Link className="lens-link" href="/privacy/">Privacy policy</Link>.</p>
 </section>;
 if(view.finished)return <section className="lens-quiz-play lens-quiz-finished"><QuizResultCard score={view.score??0} total={view.total} answered={view.answered} elapsedMs={view.elapsedMs} ranked={!view.guest} guest={view.guest} quizTitle={quizTitle} date={date} sharePath={'/quizzes/'+encodeURIComponent(slug)+'/'} leaderboardPath={rankingLink}>{streak>0&&<p className="lens-quiz-streak" role="status">🔥 {streak} day{streak===1?'':'s'} playing the daily challenge on this device.</p>}{view.guest?<div className="lens-quiz-claim"><div className="lens-quiz-claim-title"><Trophy size={21} aria-hidden="true"/><h3>Add your name to the leaderboard</h3></div><p>Save this result to both rankings. Use this browser to keep your scores together.</p>{error&&<p role="alert">{error}</p>}<form className="lens-register" onSubmit={claim}><label>Display name<input required autoComplete="nickname" placeholder="Your display name" minLength={2} maxLength={60} value={name} onChange={e=>setName(e.target.value)} disabled={busy}/></label><label className="lens-consent"><input type="checkbox" required checked={consent} onChange={e=>setConsent(e.target.checked)} disabled={busy}/><span>I agree to show my name and score publicly and use a private browser identifier to group my results. <Link className="lens-link" href="/privacy/">Privacy policy</Link>.</span></label><label className="lens-consent"><input type="checkbox" checked={shareCountry} onChange={e=>setShareCountry(e.target.checked)} disabled={busy}/><span>Include my approximate country in public country rankings (optional). My country is inferred from my network and may be inaccurate.</span></label><button type="submit" className="lens-primary" disabled={busy||!consent}>{busy?'Saving…':'Join leaderboard'} <ArrowRight size={17} aria-hidden="true"/></button></form></div>:<div className="lens-quiz-claim"><p role="status">Your score is included in the quiz and overall rankings. Country rankings include results only when country sharing was selected and a country was available.</p><Link className="lens-secondary" href="/quizzes/leaderboard/"><Trophy size={17}/> Overall leaderboard</Link></div>}</QuizResultCard></section>;
 const question=view.questions[cursor];
 return <section className="lens-quiz-play lens-quiz-active" aria-labelledby="question-heading">
  <div className="lens-question-status"><p role="status">Question <strong>{Math.min(cursor+1,view.total)}</strong> of {view.total}</p><span className={seconds<=10?'lens-question-timer urgent':'lens-question-timer'} aria-label={seconds+' seconds remaining'}><Timer size={19} aria-hidden="true"/>{seconds}s</span></div>
  <progress value={cursor} max={view.total} aria-label="Quiz progress"/>
  {question&&seconds>0?<><h2 ref={heading} tabIndex={-1} id="question-heading">{question.prompt}</h2>
   <div className="lens-answers lens-question-options">{question.options.map((option,i)=><button key={question.id+':'+i} type="button" className="lens-answer-button" onClick={()=>choose(i,cursor)}><span className="lens-answer-letter" aria-hidden="true">{String.fromCharCode(65+i)}</span><span>{option}</span><ArrowRight className="lens-answer-arrow" size={17} aria-hidden="true"/></button>)}</div>
   <p className="lens-question-instruction">Select an answer to continue automatically.</p>
  </>:<h2 id="question-heading" role="status">Submitting your results…</h2>}
  {error&&<div className="lens-quiz-error" role="alert"><p>{error}</p><button type="button" className="lens-secondary" onClick={()=>void flush()}>Retry saving</button></div>}
 </section>
}
