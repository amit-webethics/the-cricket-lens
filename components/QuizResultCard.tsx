'use client';
import {useState,type ReactNode} from 'react';
import Link from 'next/link';
import {Trophy,CheckCircle2,XCircle,Clock,Share2,Download,Link2} from 'lucide-react';
import {quizEvent,shareQuizUrl} from '../lib/quiz-analytics';
import {scorecardFile,scorecardText,type ScorecardInput} from '../lib/quiz-scorecard';
export default function QuizResultCard({score,total,answered,elapsedMs,sharePath,quizTitle='Cricket Quiz',date,ranked=false,guest=false,onAgain,leaderboardPath,children}:{score:number;total:number;answered:number;elapsedMs:number|null;sharePath:string;quizTitle?:string;date?:string;ranked?:boolean;guest?:boolean;onAgain?:()=>void;leaderboardPath?:string;children?:ReactNode}){
 const [notice,setNotice]=useState('');
 const accuracy=total?Math.round(score/total*100):0;
 const title=accuracy===100?'Perfect innings!':accuracy>=80?'Cricket expert!':accuracy>=50?'Good innings!':'Keep practising!';
 const input:ScorecardInput={score,total,answered,elapsedMs,quizTitle,ranked,date};
 const slug=sharePath.split('/')[2]||'quick-play';
 async function copyLink(){try{await navigator.clipboard.writeText(scorecardText(input)+' '+shareQuizUrl(sharePath));quizEvent('quiz_share',slug,{method:'link_copy'});setNotice('Challenge link copied.')}catch{setNotice('Unable to copy automatically. Open the quiz and copy its address.')}} 
 async function share(){
  const url=shareQuizUrl(sharePath),text=scorecardText(input);
  if(!navigator.share){await copyLink();return}
  try{
   let file:File|undefined;try{file=scorecardFile(input)}catch{}
   const files=file?[file]:[];
   if(file&&navigator.canShare?.({files})){
    await navigator.share({title:'The Cricket Lens Scorecard',text,url,files});
    quizEvent('quiz_share',slug,{method:'scorecard_share'});
   }else{
    await navigator.share({title:'The Cricket Lens Cricket Quiz',text,url});
    quizEvent('quiz_share',slug,{method:'link'});
   }
  }catch(e){if(!(e instanceof Error&&e.name==='AbortError'))setNotice('Unable to share. Download the scorecard or copy the challenge link.')}
 }
 function download(){
  try{const file=scorecardFile(input),url=URL.createObjectURL(file);const a=document.createElement('a');a.href=url;a.download=file.name;a.click();window.setTimeout(()=>URL.revokeObjectURL(url),60000);quizEvent('quiz_share',slug,{method:'image_download'});setNotice('Scorecard downloaded. Share it with your friends!')}
  catch{setNotice('Unable to create the scorecard. Try sharing the link instead.')}
 }
 return <div className="lens-quiz-result lens-polished-result">
 <div className="lens-score-panel"><span className="lens-score-trophy"><Trophy size={27} aria-hidden="true"/></span><h2>{title}</h2><div className="lens-score-number">{score}<span>/{total}</span></div><p>{accuracy}% accuracy</p><progress value={score} max={total} aria-label="Score"/></div>
 <div className="lens-result-stats">
 {[{label:'Correct',value:score,Icon:CheckCircle2,color:'correct'},{label:'Incorrect',value:Math.max(0,answered-score),Icon:XCircle,color:'incorrect'},{label:'Unanswered',value:Math.max(0,total-answered),Icon:Clock,color:''},{label:'Time taken',value:elapsedMs===null?'—':(elapsedMs/1000).toFixed(1)+'s',Icon:Clock,color:''}].map(({label,value,Icon,color})=><div key={label} className={'lens-result-stat '+color}><Icon size={18} aria-hidden="true"/><strong>{value}</strong><small>{label}</small></div>)}
 </div>
 {children}
 <div className="lens-actions lens-result-actions"><button type="button" className="lens-primary" onClick={()=>void share()}><Share2 size={17} aria-hidden="true"/> Share scorecard</button><button type="button" className="lens-secondary" onClick={()=>void download()}><Download size={17} aria-hidden="true"/> Download scorecard</button><button type="button" className="lens-secondary" onClick={()=>void copyLink()}><Link2 size={17} aria-hidden="true"/> Copy challenge link</button>{onAgain?<button type="button" className="lens-secondary" onClick={onAgain}>Play again</button>:<Link className="lens-secondary" href="/quizzes/">Try another quiz</Link>}{leaderboardPath&&<Link className="lens-secondary" href={leaderboardPath}>View leaderboard</Link>}</div>
 {notice&&<p role="status">{notice}</p>}{!children&&<p>{ranked?'Your ranked result has been recorded.':guest?'Your score is private until you choose to join the leaderboard.':'Practice results are not included in the public leaderboard.'}</p>}
 </div>
}
