'use client';
import {useEffect,useState} from 'react';
import QuizCatalogManager from './QuizCatalogManager';
import {api} from './AdminShell';
type Result={id:string;quiz_slug:string;period:string;display_name:string;score:number;completed_at:string;hidden:boolean;elapsed_ms:number|null;total:number};
export default function QuizResults(){
 const [rows,setRows]=useState<Result[]>([]),[error,setError]=useState(''),[busy,setBusy]=useState('');
 async function load(){setRows((await api('quiz-results')).items)}
 useEffect(()=>{load().catch(e=>setError(e.message))},[]);
 async function toggle(row:Result){setBusy(row.id);setError('');try{await api('quiz-results',{method:'POST',body:JSON.stringify({id:row.id,hidden:!row.hidden})});await load()}catch(e){setError(e instanceof Error?e.message:'Unable to update')}finally{setBusy('')}}
 return <div className="admin-quiz-page"><div className="admin-page-heading"><div><h1>Quiz management</h1><p>Configure timed quizzes, promote them on Instagram and moderate public results.</p></div></div>{error&&<div className="admin-alert error" role="alert">{error}</div>}<QuizCatalogManager/>
 <section className="admin-panel"><div className="admin-panel-heading"><h2>Leaderboard results</h2></div><p className="admin-quiz-note">Email addresses are not included in this list.</p><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Name</th><th>Quiz</th><th>Period</th><th>Score</th><th>Time</th><th>Visibility</th><th>Action</th></tr></thead><tbody>{rows.map(row=><tr key={row.id}><td>{row.display_name}</td><td>{row.quiz_slug}</td><td>{row.period}</td><td>{row.score}/{row.total}</td><td>{row.elapsed_ms===null?'—':(row.elapsed_ms/1000).toFixed(1)+'s'}</td><td><span className={'admin-status '+(row.hidden?'archived':'published')}>{row.hidden?'Hidden':'Public'}</span></td><td><button className="admin-secondary" disabled={!!busy} onClick={()=>void toggle(row)}>{row.hidden?'Restore':'Hide'}</button></td></tr>)}</tbody></table></div>{!rows.length&&<p className="admin-quiz-empty">No completed results yet.</p>}</section></div>
}
