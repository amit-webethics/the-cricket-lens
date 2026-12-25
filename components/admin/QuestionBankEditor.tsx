'use client';
import {useEffect,useState} from 'react';
import {Upload} from 'lucide-react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {api} from './AdminShell';

export type Question={id:string;prompt:string;options:string[];correct:number;category:string;difficulty:string;source:string;active:boolean;revision?:number};
const emptyQuestion=():Question=>({id:'',prompt:'',options:['','','',''],correct:0,category:'General cricket',difficulty:'mixed',source:'',active:false});
const difficulties=['easy','medium','hard','mixed'];
const bankHref='/admin/quiz-results/?tab=bank';
export type QuestionMode='create'|'edit'|'import';

export default function QuestionBankEditor({mode,id}:{mode:QuestionMode;id?:string}){
 const router=useRouter();
 const [question,setQuestion]=useState<Question>(emptyQuestion);
 const [importText,setImportText]=useState('');
 const [error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[loading,setLoading]=useState(mode==='edit'),[saved,setSaved]=useState(false);
 useEffect(()=>{
  setQuestion(emptyQuestion());setError('');setNotice('');
  if(mode!=='edit'){setLoading(false);return}
  let cancelled=false;
  setLoading(true);
  api('quiz-bank').then((data:{items:Question[]})=>{
   if(cancelled)return;
   const q=data.items.find(item=>item.id===id);
   if(!q)throw new Error('Question not found.');
   setQuestion({...q,options:[...q.options]});
  }).catch(e=>{if(!cancelled)setError(e instanceof Error?e.message:'Could not load question.')}).finally(()=>{if(!cancelled)setLoading(false)});
  return ()=>{cancelled=true};
 },[mode,id]);
 async function run(fn:()=>Promise<void>){if(busy||saved)return;setBusy(true);setError('');setNotice('');try{await fn()}catch(e){setError(e instanceof Error?e.message:'Request failed')}finally{setBusy(false)}}
 const post=(path:string,data:unknown)=>api(path,{method:'POST',body:JSON.stringify(data)});
 const patchQuestion=(v:Partial<Question>)=>setQuestion(old=>({...old,...v}));
 const title=mode==='import'?'Bulk import questions':mode==='edit'?'Edit question':'Add question';
 return <div className="admin-quiz-manager">
  <div className="admin-page-heading"><div><h1>{title}</h1><p>{mode==='import'?'Import a JSON file or paste questions for later review.':'Maintain a verified question in the shared question bank.'}</p></div><Link className="admin-secondary" href={bankHref}>Back to question bank</Link></div>
  {error&&<p className="admin-alert error" role="alert">{error}</p>}{notice&&<p className="admin-alert success" role="status">{notice}</p>}
  {loading?<p className="admin-loading" role="status">Loading question…</p>:mode==='edit'&&!question.id?null:mode==='import'?<section className="admin-panel admin-quiz-import"><div className="admin-panel-heading"><h2><Upload size={17}/> Bulk import (JSON)</h2></div><div className="admin-quiz-panel-body"><p className="admin-help">Import up to 500 questions per batch. Duplicate prompts are skipped; imported questions remain inactive until reviewed. Correct option uses zero-based numbering (0–3).</p><label className="admin-quiz-label admin-quiz-file">JSON file<input type="file" accept=".json,application/json" onChange={async e=>{const file=e.target.files?.[0];if(file){if(file.size>1_000_000){setError('Choose a JSON file under 1 MB.');return}setImportText(await file.text())}}}/></label><textarea className="admin-quiz-json" aria-label="Question import JSON" rows={12} value={importText} onChange={e=>setImportText(e.target.value)} placeholder={JSON.stringify([{prompt:'Example cricket question?',options:['Option A','Option B','Option C','Option D'],correct:0,category:'General cricket',difficulty:'mixed',source:'https://example.com/reference'}],null,2)}/><button type="button" className="admin-primary" disabled={busy||!importText.trim()} onClick={()=>void run(async()=>{const result=await post('quiz-bank/import',JSON.parse(importText));setImportText('');setNotice(result.imported+' imported; '+result.skipped.length+' duplicate prompts skipped.')})}>Import questions</button></div></section>:<section className="admin-panel admin-quiz-editor"><div className="admin-panel-heading"><h2>{question.id?'Edit question':'Add question'}</h2></div><form className="admin-fields admin-quiz-form" onSubmit={e=>{e.preventDefault();void run(async()=>{await post('quiz-bank',{...question,id:question.id||undefined});setSaved(true);router.replace(bankHref)})}}>
 <label className="admin-quiz-wide">Question<input required maxLength={240} value={question.prompt} onChange={e=>patchQuestion({prompt:e.target.value})}/></label>{question.options.map((option,i)=><label key={i}>Option {i+1}<input required maxLength={160} value={option} onChange={e=>patchQuestion({options:question.options.map((v,j)=>j===i?e.target.value:v)})}/></label>)}
 <label>Correct option<select value={question.correct} onChange={e=>patchQuestion({correct:Number(e.target.value)})}>{question.options.map((v,i)=><option key={i} value={i}>{i+1}. {v}</option>)}</select></label>
 <label>Category<input required value={question.category} onChange={e=>patchQuestion({category:e.target.value})}/></label><label>Difficulty<select value={question.difficulty} onChange={e=>patchQuestion({difficulty:e.target.value})}>{difficulties.map(d=><option key={d}>{d}</option>)}</select></label>
 <label className="admin-quiz-wide">Verification source (HTTPS URL)<input required type="url" value={question.source} onChange={e=>patchQuestion({source:e.target.value})}/></label>
 <label className="admin-check admin-quiz-wide admin-quiz-check"><input type="checkbox" checked={question.active} onChange={e=>patchQuestion({active:e.target.checked})}/><span>Verified and active for future quizzes</span></label><div className="admin-button-row"><button className="admin-primary" disabled={busy||saved||loading||(mode==='edit'&&!question.id)}>{busy?'Saving…':'Save question'}</button><Link className="admin-secondary" href={bankHref}>Cancel</Link></div></form></section>}
 </div>
}
