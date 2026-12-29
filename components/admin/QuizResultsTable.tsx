'use client';
import {useEffect,useState} from 'react';
import {Eye} from 'lucide-react';
import {api} from './AdminShell';
import QuizAttemptReview from './QuizAttemptReview';
type Visibility='Public'|'Hidden'|'Private';
type Result={id:string;quiz_slug:string;period:string;display_name:string;score:number;completed_at:string;hidden?:boolean;elapsed_ms:number|null;total:number;country_code?:string|null;ip_address?:string|null;visibility?:Visibility};
const countryNames=new Intl.DisplayNames(['en'],{type:'region'});
function country(code?:string|null){if(!code)return '—';try{return countryNames.of(code)||code}catch{return code}}
const dateFormat=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'});
function visibility(row:Result,completed:boolean):Visibility {
 return completed?(row.visibility||'Private'):row.hidden===true?'Hidden':row.hidden===false?'Public':'Private';
}
export default function QuizResultsTable({mode}:{mode:'leaderboard'|'completed'}){
 const completed=mode==='completed';
 const [rows,setRows]=useState<Result[]>([]),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(''),[loading,setLoading]=useState(true),[page,setPage]=useState(1),[next,setNext]=useState(false),[viewId,setViewId]=useState<string|null>(null),[refresh,setRefresh]=useState(0);
 useEffect(()=>{
  const controller=new AbortController();setLoading(true);setError('');
  api((completed?'quiz-completed':'quiz-results')+'?page='+page,{signal:controller.signal})
   .then(result=>{if(!controller.signal.aborted){if(!result.items.length&&page>1){setPage(p=>p-1);return}setRows(result.items);setNext(!!result.hasNext)}})
   .catch(e=>{if(!controller.signal.aborted)setError(e instanceof Error?e.message:'Unable to load results')})
   .finally(()=>{if(!controller.signal.aborted)setLoading(false)});
  return ()=>controller.abort();
 },[completed,page,refresh]);
 async function toggle(row:Result,status:Visibility){
  // Private attempts are never eligible for publication through admin moderation.
  if(status==='Private'||busy)return;
  const hidden=status==='Public';
  setBusy(row.id);setError('');setNotice('');
  try{
   await api('quiz-results',{method:'POST',body:JSON.stringify({id:row.id,hidden})});
   const newStatus:Visibility=hidden?'Hidden':'Public';
   setRows(current=>current.map(item=>item.id===row.id?{...item,hidden,visibility:newStatus}:item));
   setNotice(hidden?'Result hidden from all public leaderboards.':'Result shown on eligible public leaderboards.');
  }catch(e){setError(e instanceof Error?e.message:'Unable to update visibility')}finally{setBusy('')}
 }
 async function removePrivate(row:Result){
  if(!completed||row.visibility!=='Private'||busy)return;
  if(!window.confirm('Permanently delete this private quiz result?\n\n'+row.quiz_slug+' · '+row.score+'/'+row.total+' · '+dateFormat.format(new Date(row.completed_at))+'\n\nThe saved answers and attempt record will be removed. This cannot be undone.'))return;
  setBusy(row.id);setError('');setNotice('');
  try{
   await api('quiz-results/'+encodeURIComponent(row.id)+'/delete',{method:'POST',body:JSON.stringify({confirm:true})});
   setRows(current=>current.filter(item=>item.id!==row.id));
   setNotice('Private quiz result deleted.');
   setRefresh(n=>n+1);
  }catch(e){setError(e instanceof Error?e.message:'Unable to delete this quiz result')}finally{setBusy('')}
 }
 return <section className="admin-panel admin-quiz-results-panel">
  <div className="admin-panel-heading"><h2>{completed?'Completed quizzes':'Leaderboard results'}</h2></div>
  <p className="admin-quiz-note">{completed?'All completed attempts, including anonymous and hidden results. Country is approximate; IP is available for up to 90 days. All timestamps are IST.':'Hide test results or show them again without deleting any quiz history. Changes apply to all public leaderboards and champion badges. All timestamps are IST.'}</p>
  {error&&<p className="admin-alert error" role="alert">{error}</p>}
  {notice&&<p className="admin-alert success admin-quiz-visibility-notice" role="status">{notice}</p>}
  {loading?<p className="admin-quiz-empty">Loading results…</p>:<>
   <div className="admin-table-wrap"><table className="admin-table admin-quiz-results-table">
    <thead><tr><th scope="col">Name</th><th scope="col">Status</th><th scope="col">Visibility</th><th scope="col">Action</th><th scope="col">Quiz</th><th scope="col">Period</th>{completed&&<><th scope="col">Country</th><th scope="col">IP address</th></>}<th scope="col">Score</th><th scope="col">Time taken</th><th scope="col">Completed (IST)</th></tr></thead>
    <tbody>{rows.map(row=>{
     const status=visibility(row,completed),isPrivate=status==='Private',isHidden=status!=='Public';
     return <tr key={row.id}>
      <td className="admin-quiz-result-name"><b>{row.display_name}</b></td>
      <td><span className={'admin-status '+(isPrivate?'archived':'published')}>{isPrivate?'Private':'Public'}</span></td>
      <td>{isPrivate
       ?<button type="button" className="admin-secondary admin-quiz-visibility-button admin-quiz-delete-button" disabled={!!busy||!completed||row.visibility!=='Private'} aria-label={'Delete private result for '+row.quiz_slug+' ('+row.period+')'} onClick={()=>void removePrivate(row)}>{busy===row.id?'Deleting…':'Delete'}</button>
       :<button type="button" className="admin-secondary admin-quiz-visibility-button" disabled={!!busy} aria-label={(isHidden?'Show ':'Hide ')+row.display_name+' result for '+row.quiz_slug+' ('+row.period+')'} onClick={()=>void toggle(row,status)}>{busy===row.id?'Saving…':isHidden?'Show':'Hide'}</button>}</td>
      <td><button type="button" className="admin-secondary admin-quiz-review-view" aria-label={'View answers for '+row.display_name+' · '+row.quiz_slug+' · '+row.period} onClick={()=>setViewId(row.id)}><Eye size={15} aria-hidden="true"/> View</button></td>
      <td>{row.quiz_slug}</td><td>{row.period}</td>{completed&&<><td>{country(row.country_code)}</td><td className="admin-quiz-ip">{row.ip_address||'—'}</td></>}
      <td>{row.score}/{row.total}</td><td>{row.elapsed_ms===null?'—':(row.elapsed_ms/1000).toFixed(1)+'s'}</td><td>{dateFormat.format(new Date(row.completed_at))}</td>
     </tr>
    })}</tbody>
   </table></div>
   {!rows.length&&<p className="admin-quiz-empty">No completed results on this page.</p>}
   <div className="admin-quiz-toolbar admin-quiz-pagination"><button type="button" className="admin-secondary" disabled={!!busy||page===1} onClick={()=>{setNotice('');setPage(p=>p-1)}}>Previous</button><span>Page {page}</span><button type="button" className="admin-secondary" disabled={!!busy||!next} onClick={()=>{setNotice('');setPage(p=>p+1)}}>Next</button></div>
  </>}
  {viewId&&<QuizAttemptReview key={viewId} id={viewId} onClose={()=>setViewId(null)}/>}
 </section>
}
