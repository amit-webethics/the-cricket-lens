'use client';

import {useEffect,useRef,useState} from 'react';
import type {FormEvent} from 'react';
import {Upload,Image as ImageIcon,Save,Copy} from 'lucide-react';
import {api,useAdmin} from './AdminShell';
import {MAX_IMAGE_UPLOAD_BYTES,MAX_IMAGE_UPLOAD_MB} from '../../lib/cms/media-upload';

type MediaItem={id:string;filename:string;size:number;alt:string;credit:string};
type QueuedImage={id:number;file:File;alt:string;credit:string;error:string};
const allowedTypes=new Set(['image/png','image/jpeg','image/webp','image/gif']);

function ImagePreview({file,alt}:{file:File;alt:string}){
 const [url,setUrl]=useState('');
 useEffect(()=>{
  const objectUrl=URL.createObjectURL(file);
  setUrl(objectUrl);
  return()=>URL.revokeObjectURL(objectUrl);
 },[file]);
 return url?<img className="admin-upload-preview" src={url} alt={alt||'Image to upload'}/>:null;
}

export default function Media(){
 const {review}=useAdmin();
 const [items,setItems]=useState<MediaItem[]>([]);
 const [queue,setQueue]=useState<QueuedImage[]>([]);
 const [error,setError]=useState('');
 const [notice,setNotice]=useState('');
 const [busy,setBusy]=useState(false);
 const [progress,setProgress]=useState<{current:number;total:number}|null>(null);
 const [selected,setSelected]=useState<MediaItem|null>(null);
 const fileInput=useRef<HTMLInputElement>(null);
 const nextId=useRef(0);

 async function load(){
  if(!review)try{setItems((await api('media')).items)}catch(e){setError(e instanceof Error?e.message:'Unable to load the media library.')}
 }
 useEffect(()=>{load()},[review]);

 function chooseFiles(files:File[]){
  setError('');setNotice('');
  const additions:QueuedImage[]=[];
  const rejected:string[]=[];
  for(const file of files){
   if(!allowedTypes.has(file.type)||!file.size||file.size>MAX_IMAGE_UPLOAD_BYTES){
    rejected.push(file.name);continue;
   }
   additions.push({id:nextId.current++,file,alt:'',credit:'',error:''});
  }
  setQueue(current=>[...current,...additions]);
  if(rejected.length)setError('Unsupported, empty or oversized images (maximum '+MAX_IMAGE_UPLOAD_MB+' MB each): '+rejected.join(', '));
  if(fileInput.current)fileInput.current.value='';
 }

 function updateQueued(id:number,patch:Partial<Pick<QueuedImage,'alt'|'credit'|'error'>>){
  setQueue(current=>current.map(item=>item.id===id?{...item,...patch}:item));
 }

 async function uploadImages(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(review||busy||!queue.length)return;
  setError('');setNotice('');
  if(queue.some(item=>!item.alt.trim())){
   setError('Provide alternative text for every image before uploading.');return;
  }
  const batch=[...queue];
  setBusy(true);
  setProgress({current:0,total:batch.length});
  let uploaded=0;
  let failed=0;
  try{
   for(const [index,item] of batch.entries()){
    setProgress({current:index+1,total:batch.length});
    updateQueued(item.id,{error:''});
    const body=new FormData();
    body.set('file',item.file);
    body.set('alt',item.alt.trim());
    body.set('credit',item.credit.trim());
    try{
     // Separate requests keep every file within the existing server upload limit.
     await api('media',{method:'POST',body});
     uploaded++;
     setQueue(current=>current.filter(entry=>entry.id!==item.id));
    }catch(e){
     failed++;
     updateQueued(item.id,{error:e instanceof Error?e.message:'Upload failed. Please try again.'});
    }
   }
   if(uploaded){
    setNotice(uploaded===1?'1 image uploaded to the media library.':uploaded+' images uploaded to the media library.');
    await load();
   }
   if(failed)setError(failed+' '+(failed===1?'image failed':'images failed')+' to upload. Review the errors below and retry the remaining images.');
  }finally{
   setBusy(false);setProgress(null);
  }
 }

 async function saveDetails(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(!selected||busy||review)return;
  setBusy(true);setError('');setNotice('');
  try{
   await api(`media/${selected.id}`,{method:'PATCH',body:JSON.stringify({alt:selected.alt,credit:selected.credit})});
   await load();setNotice('Image details updated.');
  }catch(e){setError(e instanceof Error?e.message:'Unable to update image details.')}
  finally{setBusy(false)}
 }

 return <>
  <div className="admin-page-heading"><div><span className="admin-overline">VISUAL STORYTELLING</span><h1>Media library</h1><p>Give every image a purpose, a description and proper credit.</p></div></div>
  {error&&<div className="admin-alert error" role="alert">{error}</div>}
  {notice&&<div className="admin-alert success" role="status">{notice}</div>}
  <div className="admin-manage-grid">
   <section className="admin-panel">
    <div className="admin-panel-heading"><h2>Your images</h2><span>{items.length} files</span></div>
    {items.length?<div className="admin-media-grid">{items.map(m=><button key={m.id} type="button" disabled={busy} className={selected?.id===m.id?'selected':''} onClick={()=>{setSelected({...m});setNotice('')}}><img src={`/api/media/${m.id}`} alt={m.alt}/><b>{m.filename}</b><small>{Math.ceil(m.size/1024)} KB</small></button>)}</div>:<div className="admin-empty"><ImageIcon size={35}/><h3>Make room for the visuals.</h3><p>Upload PNG, JPEG, WebP or GIF images up to {MAX_IMAGE_UPLOAD_MB} MB each. Files are stored in PostgreSQL.</p></div>}
    {selected&&<form className="admin-fields admin-media-details" onSubmit={saveDetails}>
     <b>{selected.filename}</b>
     <label><span className="admin-field-label">Alternative text<span className="admin-required" aria-hidden="true">*</span></span><input required maxLength={250} disabled={busy} value={selected.alt} onChange={e=>setSelected({...selected,alt:e.target.value})}/></label>
     <label>Credit<input maxLength={250} disabled={busy} value={selected.credit} onChange={e=>setSelected({...selected,credit:e.target.value})}/></label>
     <label>Image URL<input readOnly value={`/api/media/${selected.id}`}/></label>
     <div className="admin-button-row"><button className="admin-secondary" type="button" onClick={async()=>{try{await navigator.clipboard.writeText(`/api/media/${selected.id}`);setNotice('Image URL copied.')}catch{setError('Select and copy the image URL above.')}}}><Copy size={15}/>Copy URL</button><button className="admin-primary" disabled={review||busy}><Save size={15}/>Save details</button></div>
    </form>}
   </section>
   <section className="admin-panel admin-form-panel">
    <div className="admin-panel-heading"><h2>Upload images</h2><span>{queue.length?queue.length+' selected':''}</span></div>
    <form className="admin-fields" onSubmit={uploadImages}>
     <label className="admin-upload"><Upload size={28}/><b>Choose one or more images</b><small>PNG, JPEG, WebP, GIF · Max {MAX_IMAGE_UPLOAD_MB} MB per image</small><input ref={fileInput} type="file" multiple disabled={review||busy} accept="image/png,image/jpeg,image/webp,image/gif" onChange={e=>chooseFiles(Array.from(e.target.files??[]))}/></label>
     {queue.map(item=><div className="admin-section-editor admin-fields" key={item.id}>
      <b>{item.file.name}</b><small>{Math.ceil(item.file.size/1024)} KB</small>
      <ImagePreview file={item.file} alt={item.alt}/>
      <label><span className="admin-field-label">Alternative text<span className="admin-required" aria-hidden="true">*</span></span><input required maxLength={250} disabled={busy} value={item.alt} onChange={e=>updateQueued(item.id,{alt:e.target.value})} placeholder="Describe the scene for readers"/></label>
      <label>Image credit<input maxLength={250} disabled={busy} value={item.credit} onChange={e=>updateQueued(item.id,{credit:e.target.value})} placeholder="Photographer / licence"/></label>
      {item.error&&<p className="admin-alert error" role="alert">{item.error}</p>}
      <div><button className="admin-secondary" type="button" disabled={busy} onClick={()=>setQueue(current=>current.filter(entry=>entry.id!==item.id))}>Remove image</button></div>
     </div>)}
     <small className="admin-help">Upload images you own or are licensed to use. Public image URLs can be viewed by anyone.</small>
     {progress&&<p role="status">Uploading image {progress.current} of {progress.total}…</p>}
     <button className="admin-primary" disabled={review||busy||!queue.length}><Upload size={16}/>{progress?'Uploading…':queue.length>1?`Upload ${queue.length} images`:'Upload image'}</button>
    </form>
   </section>
  </div>
 </>;
}
