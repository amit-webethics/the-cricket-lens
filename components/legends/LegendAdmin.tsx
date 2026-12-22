'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {api} from '../admin/AdminShell';
import {collections,eras,legendPath,legendSchema,type Legend,type LegendBlock,type LegendImage,type LegendStatistics,type LegendEntry} from '../../lib/legends/schema';
import {salimDuraniDraft} from '../../lib/legends/pilot';
import LegendProfile from './LegendProfile';

type ListRow={id:string;slug:string;collection:'india'|'world';status:Legend['status'];name:string;title:string;revision:number;updated_at:string};
export type Media={id:string;filename:string;alt:string;credit:string;size:number};
const blank=():Legend=>({title:'',slug:'',status:'draft',collection:'india',name:'',country:'India',era:eras[1],careerSpan:'',role:'',gender:'men',subtitle:'',introduction:'',portrait:null,cover:null,featured:false,verified:false,blocks:[],statistics:[],achievements:[],sources:[],seoTitle:'',seoDescription:''});
const emptyImage=():LegendImage=>({url:'',alt:'',caption:'',credit:'',rights:'',rightsConfirmed:false});
const emptyBlock=():LegendBlock=>({type:'story',heading:'',date:'',body:[],layout:'full',images:[]});
const emptyStat=():LegendStatistics=>({format:'Test',matches:null,runs:null,highestScore:'',battingAverage:null,centuries:null,fifties:null,wickets:null,bowlingAverage:null,bestBowling:'',fiveWicketHauls:null,catches:null,sourceUrl:''});
const slugify=(s:string)=>s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const formats=['Test','ODI','T20I','First-class','List A','Domestic T20'] as const;
const blockTypes=['story','milestone','moment','gallery','quote','legacy'] as const;
const statFields=[['matches','Matches'],['runs','Runs'],['battingAverage','Batting average'],['centuries','Centuries'],['fifties','Fifties'],['wickets','Wickets'],['bowlingAverage','Bowling average'],['fiveWicketHauls','Five-wicket hauls'],['catches','Catches']] as const;
const move=<T,>(list:T[],index:number,offset:number)=>{const copy=list.slice(),next=index+offset;if(next>=0&&next<copy.length)[copy[index],copy[next]]=[copy[next],copy[index]];return copy;};

export function ImageEditor({label,value,onChange,media,loadMedia}:{label:string;value:LegendImage|null;onChange:(value:LegendImage|null)=>void;media:Media[]|null;loadMedia:()=>void}){
  if(!value)return <button type="button" className="legend-admin-secondary" onClick={()=>onChange(emptyImage())}>+ {label}</button>;
  const update=(patch:Partial<LegendImage>)=>onChange({...value,...patch});
  return <fieldset className="legend-admin-media"><legend>{label}</legend>
    <div className="legend-admin-actions"><button type="button" className="legend-admin-secondary" onClick={loadMedia}>Load Media Library</button><Link target="_blank" href="/admin/media/">Upload or manage photos</Link><button type="button" className="legend-admin-secondary danger" onClick={()=>onChange(null)}>Remove image</button></div>
    {media&&<label>Choose saved image<select value={value.url} onChange={e=>{const image=media.find(m=>'/api/media/'+m.id===e.target.value);if(image)onChange({...emptyImage(),url:e.target.value,alt:image.alt,credit:image.credit});}}><option value="">Choose a file</option>{media.map(m=><option key={m.id} value={'/api/media/'+m.id}>{m.filename} ({Math.round(m.size/1024)} KB)</option>)}</select></label>}
    <div className="legend-admin-grid">
      <label>Image URL<input value={value.url} onChange={e=>update({url:e.target.value,rightsConfirmed:false})}/></label>
      <label>Alternative text<input value={value.alt} onChange={e=>update({alt:e.target.value})}/></label>
      <label>Credit<input value={value.credit} onChange={e=>update({credit:e.target.value,rightsConfirmed:false})}/></label>
      <label>Licence / permission evidence<input value={value.rights} onChange={e=>update({rights:e.target.value,rightsConfirmed:false})}/></label>
    </div>
    <label>Caption<textarea rows={2} value={value.caption} onChange={e=>update({caption:e.target.value})}/></label>
    <label className="legend-admin-check"><input type="checkbox" checked={value.rightsConfirmed} onChange={e=>update({rightsConfirmed:e.target.checked})}/> I have verified that this photograph may be published on The Cricket Lens, including its intended monetisation use.</label>
    <p className="legend-admin-help">Use a properly licensed, compressed WebP or JPEG, ideally below 250 KB. Photo credit alone is not permission.</p>
  </fieldset>;
}

export default function LegendAdmin(){
  const [items,setItems]=useState<ListRow[]>([]);
  const [data,setData]=useState<Legend|null>(null);
  const [identity,setIdentity]=useState<{id:string;revision:number}|null>(null);
  const [busy,setBusy]=useState(false);
  const [loading,setLoading]=useState(true);
  const [preview,setPreview]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [dirty,setDirty]=useState(false);
  const [media,setMedia]=useState<Media[]|null>(null);
  const [importText,setImportText]=useState('');
  async function refresh(){setLoading(true);try{const r=await api('legends');setItems(r.items);}catch(e:any){setError(e.message);}finally{setLoading(false);}}
  useEffect(()=>{refresh();},[]);
  useEffect(()=>{const protect=(event:BeforeUnloadEvent)=>{if(dirty){event.preventDefault();event.returnValue='';}};window.addEventListener('beforeunload',protect);return()=>window.removeEventListener('beforeunload',protect);},[dirty]);
  const canLeave=()=>!dirty||window.confirm('Discard unsaved profile changes?');
  function openNew(pilot=false){if(!canLeave())return;setData(pilot?structuredClone(salimDuraniDraft):blank());setIdentity(null);setError('');setNotice(pilot?'Pilot draft loaded. Review every source and add permitted images before publishing.':'');setPreview(false);setDirty(true);}
  async function openItem(id:string){if(!canLeave())return;setBusy(true);setError('');setNotice('');try{const r=await api('legends?id='+encodeURIComponent(id));const entry:LegendEntry=r.item;setData(entry);setIdentity({id:entry.id,revision:entry.revision});setPreview(false);setDirty(false);}catch(e:any){setError(e.message);}finally{setBusy(false);}}
  function update(patch:Partial<Legend>){setData(old=>old?({...old,...patch}):old);setDirty(true);}
  async function loadMedia(){if(media)return;try{const r=await api('media');setMedia(r.items);}catch(e:any){setError(e.message);}}
  async function save(status:Legend['status']){
    if(!data)return;
    const result=legendSchema.safeParse({...data,status});if(!result.success){setError(result.error.issues.map(i=>i.path.join('.')+': '+i.message).join('\n'));return;}
    if(status==='draft'&&data.status==='published'&&!window.confirm('Move this published profile back to draft and remove it from the public website?'))return;
    if(status==='published'&&!window.confirm('Publish this reviewed profile to the public Legends collection?'))return;
    setBusy(true);setError('');setNotice('');
    try{const r=await api('legends',{method:identity?'PUT':'POST',body:JSON.stringify({...identity,data:result.data})});const entry:LegendEntry=r.item;setData(entry);setIdentity({id:entry.id,revision:entry.revision});setDirty(false);setNotice(status==='published'?'Profile published.':status==='archived'?'Profile archived.':'Draft saved.');await refresh();}catch(e:any){setError(e.message);}finally{setBusy(false);}
  }
  function editBlock(index:number,patch:Partial<LegendBlock>){if(data)update({blocks:data.blocks.map((b,i)=>i===index?{...b,...patch}:b)});}
  function editStat(index:number,patch:Partial<LegendStatistics>){if(data)update({statistics:data.statistics.map((s,i)=>i===index?{...s,...patch}:s)});}
  function importProfile(){try{const parsed=legendSchema.parse({...JSON.parse(importText),status:'draft',verified:false});update(parsed);setImportText('');setNotice('Structured draft loaded into the editor. Save it to keep the changes.');}catch(e:any){setError(e.message);}}
  if(!data)return <div className="legend-admin">
    <header className="legend-admin-header"><div><h1>Cricket Legends</h1><p>Manage Gems of Indian Cricket and Gems of World Cricket.</p></div><div className="legend-admin-actions"><button className="legend-admin-secondary" onClick={()=>openNew(true)} disabled={busy}>Load Salim Durani draft</button><button className="legend-admin-primary" onClick={()=>openNew()} disabled={busy}>+ New legend</button></div></header>
    {error&&<div className="legend-admin-error" role="alert">{error}</div>}
    {loading?<p>Loading profiles…</p>:<div className="legend-admin-panel"><h2>All profiles</h2>{items.length===0?<p>No saved profiles. Start with the pilot draft or create a new legend.</p>:<div className="legend-admin-table">{items.map(item=><div key={item.id} className="legend-admin-row"><div><strong>{item.name}</strong><small>{collections[item.collection].title}</small></div><span className="legend-admin-status">{item.status}</span><button className="legend-admin-secondary" disabled={busy} onClick={()=>openItem(item.id)}>Edit profile</button></div>)}</div>}</div>}
    <p className="legend-admin-help">Profile data is fetched only for the selected entry. Images are loaded from the existing Media Library only when requested.</p>
  </div>;
  return <div className="legend-admin">
    <header className="legend-admin-header"><div><button type="button" className="legend-admin-secondary" onClick={()=>{if(canLeave()){setData(null);setDirty(false);setPreview(false);setError('');setNotice('');}}}>← All legends</button><h1>{data.name||'New legend'}</h1><p>{data.status} {dirty?'· unsaved changes':''}</p></div><div className="legend-admin-actions"><button className="legend-admin-secondary" onClick={()=>setPreview(!preview)}>{preview?'Back to editor':'Preview'}</button>{identity&&data.status==='published'&&<Link href={legendPath(data)} target="_blank">View live</Link>}<button className="legend-admin-secondary" disabled={busy} onClick={()=>save('draft')}>Save draft</button><button className="legend-admin-primary" disabled={busy} onClick={()=>save('published')}>Publish</button>{identity&&<button className="legend-admin-secondary danger" disabled={busy} onClick={()=>{if(window.confirm('Archive and unpublish this profile?'))save('archived');}}>Archive</button>}</div></header>
    {error&&<div className="legend-admin-error" role="alert">{error}</div>}{notice&&<div className="legend-admin-notice" role="status">{notice}</div>}
    {preview?<div className="legend-admin-preview"><p className="legend-admin-help">Private preview · current unsaved content</p><LegendProfile profile={data} preview/></div>:<>
    <section className="legend-admin-panel"><h2>Player information</h2>
      <div className="legend-admin-grid">
        <label>Player name<input value={data.name} onChange={e=>update({name:e.target.value,...(!identity?{slug:slugify(e.target.value)}:{})})}/></label>
        <label>Profile title<input value={data.title} onChange={e=>update({title:e.target.value})}/></label>
        <label>Slug<input value={data.slug} onChange={e=>update({slug:e.target.value})}/></label>
        <label>Collection<select value={data.collection} onChange={e=>update({collection:e.target.value as Legend['collection']})}>{Object.entries(collections).map(([k,v])=><option key={k} value={k}>{v.title}</option>)}</select></label>
        <label>Country<input value={data.country} onChange={e=>update({country:e.target.value})}/></label>
        <label>Era<select value={data.era} onChange={e=>update({era:e.target.value as Legend['era']})}>{eras.map(era=><option key={era}>{era}</option>)}</select></label>
        <label>Playing role<input value={data.role} onChange={e=>update({role:e.target.value})}/></label>
        <label>Career span<input value={data.careerSpan} onChange={e=>update({careerSpan:e.target.value})}/></label>
        <label>Player group<select value={data.gender} onChange={e=>update({gender:e.target.value as Legend['gender']})}><option value="men">Men</option><option value="women">Women</option><option value="other">Other</option></select></label>
        <label>Subtitle<input value={data.subtitle} onChange={e=>update({subtitle:e.target.value})}/></label>
      </div>
      <label>Introduction<textarea rows={4} value={data.introduction} onChange={e=>update({introduction:e.target.value})}/></label>
      <label className="legend-admin-check"><input type="checkbox" checked={data.featured} onChange={e=>update({featured:e.target.checked})}/> Feature first in this collection</label>
      <ImageEditor label="Cover photograph" value={data.cover} onChange={cover=>update({cover})} media={media} loadMedia={loadMedia}/>
      <ImageEditor label="Player portrait" value={data.portrait} onChange={portrait=>update({portrait})} media={media} loadMedia={loadMedia}/>
    </section>
    <section className="legend-admin-panel"><h2>Story builder</h2>
      {data.blocks.map((block,i)=><fieldset key={i} className="legend-admin-block"><legend>{i+1}. {block.heading||'New block'}</legend><div className="legend-admin-actions"><button className="legend-admin-secondary" type="button" disabled={i===0} onClick={()=>update({blocks:move(data.blocks,i,-1)})}>↑ Move up</button><button className="legend-admin-secondary" type="button" disabled={i===data.blocks.length-1} onClick={()=>update({blocks:move(data.blocks,i,1)})}>↓ Move down</button><button className="legend-admin-secondary danger" type="button" onClick={()=>update({blocks:data.blocks.filter((_,n)=>n!==i)})}>Remove block</button></div>
        <div className="legend-admin-grid"><label>Block type<select value={block.type} onChange={e=>editBlock(i,{type:e.target.value as LegendBlock['type']})}>{blockTypes.map(type=><option key={type}>{type}</option>)}</select></label><label>Heading<input value={block.heading} onChange={e=>editBlock(i,{heading:e.target.value})}/></label><label>Date or era<input value={block.date} onChange={e=>editBlock(i,{date:e.target.value})}/></label><label>Image layout<select value={block.layout} onChange={e=>editBlock(i,{layout:e.target.value as LegendBlock['layout']})}>{['full','left','right','gallery'].map(layout=><option key={layout}>{layout}</option>)}</select></label></div>
        <label>Content (separate paragraphs with a blank line)<textarea rows={6} value={block.body.join('\n\n')} onChange={e=>editBlock(i,{body:e.target.value.split(/\n\n/)})}/></label>
        <label>Reference URL<input value={block.sourceUrl||''} onChange={e=>editBlock(i,{sourceUrl:e.target.value||undefined})}/></label>
        {block.images.map((image,n)=><ImageEditor key={n} label={'Section photo '+(n+1)} value={image} onChange={next=>editBlock(i,{images:next?block.images.map((img,j)=>j===n?next:img):block.images.filter((_,j)=>j!==n)})} media={media} loadMedia={loadMedia}/>)}
        <button type="button" className="legend-admin-secondary" disabled={block.images.length>=8} onClick={()=>editBlock(i,{images:[...block.images,emptyImage()]})}>+ Add section photo</button>
      </fieldset>)}
      <button className="legend-admin-primary" type="button" onClick={()=>update({blocks:[...data.blocks,emptyBlock()]})}>+ Add content block</button>
    </section>
    <section className="legend-admin-panel"><h2>Career statistics</h2><p className="legend-admin-help">Use verified career totals; leave unknown fields blank, never zero unless the statistic really is zero. No live API is called.</p>
      {data.statistics.map((stat,i)=><fieldset key={i} className="legend-admin-block"><legend>{stat.format}</legend><div className="legend-admin-grid"><label>Format<select value={stat.format} onChange={e=>editStat(i,{format:e.target.value as LegendStatistics['format']})}>{formats.map(format=><option key={format}>{format}</option>)}</select></label>
        {statFields.map(([key,label])=><label key={key}>{label}<input type="number" min="0" step={key.endsWith('Average')?'0.01':'1'} value={stat[key]??''} onChange={e=>editStat(i,{[key]:e.target.value===''?null:Number(e.target.value)})}/></label>)}
        <label>Highest score<input value={stat.highestScore} onChange={e=>editStat(i,{highestScore:e.target.value})}/></label><label>Best bowling<input value={stat.bestBowling} onChange={e=>editStat(i,{bestBowling:e.target.value})}/></label></div>
        <label>Source URL<input value={stat.sourceUrl} onChange={e=>editStat(i,{sourceUrl:e.target.value})}/></label><button className="legend-admin-secondary danger" onClick={()=>update({statistics:data.statistics.filter((_,n)=>n!==i)})}>Remove format</button>
      </fieldset>)}
      <button className="legend-admin-secondary" disabled={data.statistics.length>=formats.length} onClick={()=>update({statistics:[...data.statistics,{...emptyStat(),format:formats.find(f=>!data.statistics.some(s=>s.format===f))||'Test'}]})}>+ Add format</button>
    </section>
    <section className="legend-admin-panel"><h2>Records &amp; achievements</h2>{data.achievements.map((achievement,i)=><fieldset key={i} className="legend-admin-block"><legend>Achievement {i+1}</legend>
      <div className="legend-admin-grid"><label>Title<input value={achievement.title} onChange={e=>update({achievements:data.achievements.map((a,n)=>n===i?{...a,title:e.target.value}:a)})}/></label><label>Year<input value={achievement.year} onChange={e=>update({achievements:data.achievements.map((a,n)=>n===i?{...a,year:e.target.value}:a)})}/></label></div>
      <label>Description<textarea value={achievement.description} onChange={e=>update({achievements:data.achievements.map((a,n)=>n===i?{...a,description:e.target.value}:a)})}/></label><label>Source<input value={achievement.sourceUrl} onChange={e=>update({achievements:data.achievements.map((a,n)=>n===i?{...a,sourceUrl:e.target.value}:a)})}/></label>
      <button className="legend-admin-secondary danger" onClick={()=>update({achievements:data.achievements.filter((_,n)=>n!==i)})}>Remove achievement</button></fieldset>)}
      <button className="legend-admin-secondary" onClick={()=>update({achievements:[...data.achievements,{title:'',year:'',description:'',sourceUrl:''}]})}>+ Add achievement</button>
    </section>
    <section className="legend-admin-panel"><h2>Research &amp; SEO</h2>
      {data.sources.map((source,i)=><div className="legend-admin-grid" key={i}><label>Reference name<input value={source.label} onChange={e=>update({sources:data.sources.map((s,n)=>n===i?{...s,label:e.target.value}:s)})}/></label><label>URL<input value={source.url} onChange={e=>update({sources:data.sources.map((s,n)=>n===i?{...s,url:e.target.value}:s)})}/></label><button className="legend-admin-secondary danger" onClick={()=>update({sources:data.sources.filter((_,n)=>n!==i)})}>Remove reference</button></div>)}
      <button className="legend-admin-secondary" onClick={()=>update({sources:[...data.sources,{label:'',url:''}]})}>+ Add reference</button>
      <label>SEO title<input maxLength={70} value={data.seoTitle} onChange={e=>update({seoTitle:e.target.value})}/></label><label>SEO description<textarea maxLength={180} rows={3} value={data.seoDescription} onChange={e=>update({seoDescription:e.target.value})}/></label>
      <label className="legend-admin-check"><input type="checkbox" checked={data.verified} onChange={e=>update({verified:e.target.checked})}/> I have checked the facts, statistics and references and approve this original editorial story for publication.</label>
    </section>
    {!identity&&<details className="legend-admin-panel"><summary>Import structured JSON draft</summary><label>Paste profile JSON<textarea rows={6} value={importText} onChange={e=>setImportText(e.target.value)}/></label><button className="legend-admin-secondary" onClick={importProfile}>Load into editor</button></details>}
    </>}
  </div>;
}
