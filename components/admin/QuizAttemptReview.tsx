'use client';
import {useEffect,useRef,useState} from 'react';
import {X,CheckCircle2,XCircle,Clock,HelpCircle} from 'lucide-react';
import {api} from './AdminShell';
import type {CompletedQuizReview} from '../../lib/quiz-admin-report';
const dateFormat=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'});
const countryNames=new Intl.DisplayNames(['en'],{type:'region'});
function country(code:string|null){if(!code)return '—';try{return countryNames.of(code)||code}catch{return code}}
function ResultTime({value}:{value:number|null}){return <>{value===null?'—':(value/1000).toFixed(1)+'s'}</>}
export default function QuizAttemptReview({id,onClose}:{id:string;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null);
 const [data,setData]=useState<CompletedQuizReview|null>(null),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 useEffect(()=>{
  const node=dialog.current;if(node&&!node.open)node.showModal();
  return ()=>{if(node?.open)node.close()};
 },[]);
 useEffect(()=>{
  const controller=new AbortController();setData(null);setError('');
  api('quiz-results/'+encodeURIComponent(id),{signal:controller.signal})
   .then(result=>{if(!controller.signal.aborted)setData(result)})
   .catch(e=>{if(!controller.signal.aborted)setError(e instanceof Error?e.message:'Unable to load this quiz result')});
  return ()=>controller.abort();
 },[id,retry]);
 const review=data?.review;
 return <dialog className="admin-quiz-review-dialog" ref={dialog} aria-labelledby="quiz-review-title" onCancel={e=>{e.preventDefault();onClose()}}>
  <header className="admin-quiz-review-header"><div><h2 id="quiz-review-title">Quiz attempt review</h2>{data&&<p>{data.display_name} · {data.quiz_slug}</p>}</div><button type="button" className="admin-secondary admin-quiz-review-close" aria-label="Close quiz attempt review" onClick={onClose}><X size={19}/></button></header>
  <div className="admin-quiz-review-content">
   {error?<div role="alert" className="admin-alert error">{error} <button type="button" className="admin-secondary" onClick={()=>setRetry(n=>n+1)}>Retry</button></div>:!data||!review?<p role="status" className="admin-loading">Loading saved answers…</p>:<>
    <dl className="admin-quiz-review-details">
     <div><dt>Status</dt><dd><span className={'admin-status '+(data.status==='Public'?'published':'archived')}>{data.status}</span></dd></div>
     <div><dt>Visibility</dt><dd>{data.hidden?'Hidden':'Shown'}</dd></div>
     <div><dt>Period</dt><dd>{data.period}</dd></div>
     <div><dt>Country</dt><dd>{country(data.country_code)}</dd></div>
     <div><dt>IP address</dt><dd className="admin-quiz-ip">{data.ip_address||'—'}</dd></div>
     <div><dt>Completed time (IST)</dt><dd>{dateFormat.format(new Date(data.completed_at))}</dd></div>
    </dl>
    <p className="admin-quiz-review-privacy-note">Country is approximate. IP address is retained for up to 90 days.</p>
    <div className="admin-quiz-review-summary">
     <div><span>Recorded score</span><strong>{data.score??'—'}/{data.total}</strong></div><div><span>Time taken</span><strong><ResultTime value={data.elapsed_ms}/></strong></div>
     {review.answersAvailable&&<><div className="correct"><span>Correct</span><strong>{review.correct}</strong></div><div className="incorrect"><span>Incorrect</span><strong>{review.incorrect}</strong></div><div><span>Unanswered</span><strong>{review.unanswered}</strong></div></>}
    </div>
    {review.verifiedScore!==null&&<p role="status" className={'admin-alert '+(review.verifiedScore===data.score?'success':'error')}>{review.verifiedScore===data.score?'Verified: saved answers match the recorded score.':'Score discrepancy: saved answers total '+review.verifiedScore+' but the recorded score is '+data.score+'.'}</p>}
    {!review.answersAvailable?<p className="admin-alert">Individual answers were not saved for this older practice attempt. The original questions and recorded score are available, but the selected answers cannot be verified.</p>:review.unavailable>0&&<p className="admin-alert">Some stored question or answer details are unavailable. The recorded score cannot be fully verified.</p>}
    <ol className="admin-quiz-review-questions">{review.questions.map(q=>{const Icon=q.outcome==='Correct'?CheckCircle2:q.outcome==='Incorrect'?XCircle:q.outcome==='Unanswered'?Clock:HelpCircle;return <li key={q.number} className="admin-quiz-review-question">
     <div className="admin-quiz-review-question-title"><h3>{q.number}. {q.prompt}</h3><span className={'admin-quiz-answer-state '+q.outcome.toLowerCase()}><Icon size={15} aria-hidden="true"/>{q.outcome}</span></div>
     <ol className="admin-quiz-review-options" type="A">{q.options.map((option,i)=><li key={i} className={(i===q.correct?'answer-correct ':'')+(i===q.selected&&i!==q.correct?'answer-incorrect':'')}><span>{option}</span><span className="admin-quiz-option-label">{i===q.selected?'Selected':''}{i===q.correct?(i===q.selected?' · Correct answer':'Correct answer'):''}</span></li>)}</ol>
     <div className="admin-quiz-review-answer"><span><b>Player answered:</b> {q.selected!==null?q.options[q.selected]:q.outcome==='Unanswered'?'Not answered':'Unavailable'}</span><span><b>Correct answer:</b> {q.correct!==null?q.options[q.correct]:'Unavailable'}</span></div>
    </li>})}</ol>
   </>}
  </div>
  <footer className="admin-quiz-review-footer"><button className="admin-secondary" type="button" onClick={onClose}>Close</button></footer>
 </dialog>
}
