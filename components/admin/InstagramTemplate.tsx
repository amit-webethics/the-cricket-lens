'use client';
import {useEffect,useRef,useState} from 'react';
import {Download,ExternalLink,Facebook,Instagram} from 'lucide-react';
import {FACEBOOK_PAGE_COMPOSER,trackedPromotionUrl} from '../../lib/social-promotion';
import {GRAPHIC_KINDS,GRAPHIC_FORMATS,PROMOTION_WEEK,renderSocialGraphic,type GraphicKind,type GraphicFormat} from '../../lib/social-graphic';

// Standalone social teasers are deliberately separate from ranked quiz questions.
// Facts verified against https://www.icc-cricket.com/media-releases/memory-lane-how-the-icc-mens-t20-world-cups-have-been-won
const teasers=[
 {question:'Who took 3/9 in the 2012 men’s T20 World Cup final?',choices:['Sunil Narine','Dwayne Bravo','Ravi Rampaul','Andre Russell'],answer:'Sunil Narine'},
 {question:'Which batter scored 85 not out in the 2016 men’s T20 World Cup final?',choices:['Carlos Brathwaite','Chris Gayle','Marlon Samuels','Darren Sammy'],answer:'Marlon Samuels'},
 {question:'Who hit 54 not out in the 2009 men’s T20 World Cup final?',choices:['Younis Khan','Shoaib Malik','Kamran Akmal','Shahid Afridi'],answer:'Shahid Afridi'},
 {question:'Which city hosted the final of the 2010 men’s T20 World Cup?',choices:['Kingston','Bridgetown','Gros Islet','Port of Spain'],answer:'Bridgetown'},
 {question:'Which team did Pakistan defeat in the 2009 men’s T20 World Cup final?',choices:['India','England','Sri Lanka','Australia'],answer:'Sri Lanka'},
 {question:'Who scored 85 for New Zealand in the 2021 men’s T20 World Cup final?',choices:['Martin Guptill','Daryl Mitchell','Devon Conway','Kane Williamson'],answer:'Kane Williamson'},
 {question:'Which nation defeated England on the last ball of the 2009 men’s T20 World Cup opener?',choices:['Netherlands','Ireland','Scotland','South Africa'],answer:'Netherlands'}
];

export default function InstagramTemplate(){
 const [title,setTitle]=useState('');
 const [message,setMessage]=useState('');
 const [kind,setKind]=useState<GraphicKind>('quiz');
 const [format,setFormat]=useState<GraphicFormat>('feed');
 const [teaserIndex,setTeaserIndex]=useState(-1);
 const [fits,setFits]=useState(true);
 const [error,setError]=useState('');
 const [notice,setNotice]=useState('');
 const canvasRef=useRef<HTMLCanvasElement>(null);
 const {width,height}=GRAPHIC_FORMATS[format];
 const spec=GRAPHIC_KINDS[kind];
 const brand=()=>getComputedStyle(document.body).getPropertyValue('--brand').trim()||'#0a60c4';
 useEffect(()=>{
  let active=true;
  const draw=()=>{if(active&&canvasRef.current)setFits(renderSocialGraphic(canvasRef.current,kind,title,message,brand()));};
  draw();void document.fonts?.ready.then(draw);
  return()=>{active=false};
 },[title,message,kind,format]);
 function loadTeaser(){
  const date=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const day=Math.floor(Date.parse(date+'T00:00:00Z')/86400000);
  const i=teaserIndex<0?(Number.isFinite(day)?day%teasers.length:0):(teaserIndex+1)%teasers.length;
  const q=teasers[i];setKind('quiz');setTeaserIndex(i);setTitle(q.question);
  setMessage(q.choices.map((option,n)=>String.fromCharCode(65+n)+'. '+option).join('\n'));
  setError('');setNotice('');
 }
 function loadPlan(index:number){
  const post=PROMOTION_WEEK[index];if(!post)return;
  setKind(post.kind);setTitle(post.title);setMessage(post.message);setTeaserIndex(-1);setNotice('');setError('');
 }
 async function copyCaption(platform:'instagram'|'facebook'){
  const url=trackedPromotionUrl(spec.path,platform,spec.campaign);
  const action=kind==='quiz'?'Comment your answer or share your score and play today’s free daily challenge.':kind==='fact'?'Discover more stories from cricket history.':kind==='record'?'Explore the cricket record books.':kind==='news'?'Read the latest cricket news and analysis.':'Discover more on The Cricket Lens.';
  const call=platform==='instagram'?'Link in bio for the quiz; use the Story link sticker for other pages.':url;
  const ending=platform==='instagram'?url:'';
  const tags=kind==='quiz'?'#CricketQuiz #Cricket #TheCricketLens':'#Cricket #TheCricketLens';
  try{await navigator.clipboard.writeText([title,message,action,call,ending,tags].filter(Boolean).join('\n\n'));setNotice('Caption copied. Paste it into your social post.')}
  catch{setNotice('Clipboard unavailable. Copy the text manually.')}
 }
 function download(){
  setError('');const canvas=canvasRef.current;
  if(!canvas||!renderSocialGraphic(canvas,kind,title,message,brand())){setFits(false);return;}
  try{const link=document.createElement('a');link.href=canvas.toDataURL('image/jpeg',0.95);link.download='thecriclens-'+kind+'-'+format+'-'+(title.trim().toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60)||'template')+'.jpg';document.body.appendChild(link);link.click();link.remove()}
  catch{setError('Unable to download the image. Please try again.')}
 }
 return <div className="admin-instagram-grid">
  <section className="admin-panel admin-form-panel" aria-labelledby="instagram-template-title">
   <div className="admin-panel-heading"><h2 id="instagram-template-title">Custom branded post</h2></div>
   <div className="admin-fields admin-instagram-fields">
    <label>Template<select value={kind} onChange={e=>{setKind(e.target.value as GraphicKind);setTeaserIndex(-1);setNotice('')}}>
    <option value="quiz">Daily quiz / trivia</option><option value="fact">Cricket fact / iconic moment</option><option value="record">Player or team records</option><option value="news">Cricket news</option><option value="announcement">General announcement</option>
    </select></label>
    <label>Image format<select value={format} onChange={e=>setFormat(e.target.value as GraphicFormat)}><option value="feed">Portrait feed (1080 × 1350)</option><option value="square">Square feed (1080 × 1080)</option><option value="story">Story / Reel cover (1080 × 1920)</option></select></label>
    <div className="admin-button-row"><button type="button" className="admin-primary" onClick={loadTeaser}>{teaserIndex<0?'Generate today’s quiz teaser':'Generate another teaser'}</button>{teaserIndex>=0&&<button type="button" className="admin-secondary" onClick={()=>setNotice('Answer: '+teasers[teaserIndex].answer)}>Show answer (admin only)</button>}</div>
    <label>Headline<textarea rows={3} maxLength={160} value={title} placeholder="e.g. How well do you know cricket?" onChange={e=>{setTitle(e.target.value);setTeaserIndex(-1);setError('')}}/><small className="admin-instagram-count">{title.length} / 160 characters</small></label>
    <label>Supporting text (optional)<textarea rows={5} maxLength={300} value={message} placeholder="Add your quiz choices, cricket fact or message…" onChange={e=>{setMessage(e.target.value);setTeaserIndex(-1);setError('')}}/><small className="admin-instagram-count">{message.length} / 300 characters</small></label>
    {!fits&&<p className="admin-alert error" role="alert">The text is too long to fit comfortably. Shorten it or choose a taller format.</p>}{error&&<p className="admin-alert error" role="alert">{error}</p>}
    <div className="admin-button-row"><button type="button" className="admin-primary" disabled={!fits} onClick={download}><Download size={16}/>Download {title.trim()||message.trim()?'image':'blank template'}</button><button type="button" className="admin-secondary" disabled={!title&&!message} onClick={()=>{setTitle('');setMessage('');setError('');setNotice('');setTeaserIndex(-1)}}>Clear text</button></div>
    {(title.trim()||message.trim())&&<div className="admin-button-row"><button type="button" className="admin-secondary" onClick={()=>void copyCaption('instagram')}>Copy Instagram caption</button><button type="button" className="admin-secondary" onClick={()=>void copyCaption('facebook')}>Copy Facebook caption</button><a className="admin-secondary" href={FACEBOOK_PAGE_COMPOSER} target="_blank" rel="noopener noreferrer"><Facebook size={16}/>Open Meta composer <ExternalLink size={14}/></a></div>}
    {notice&&<p role="status" className="admin-help">{notice}</p>}
    <label>Seven-day promotion plan<select defaultValue="" onChange={e=>{if(e.target.value)loadPlan(Number(e.target.value)-1);e.target.value=''}}><option value="">Choose a ready-to-edit post</option>{PROMOTION_WEEK.map((p,i)=><option key={p.day} value={i+1}>{p.day} · {p.time} · {p.note}</option>)}</select></label>
    <p className="admin-help">Suggested times are an experiment, not guaranteed optimal times. Load a draft, review it, download the graphic and schedule manually in Meta Business Suite. Nothing is auto-published.</p>
   </div>
  </section>
  <section className="admin-panel admin-form-panel" aria-labelledby="instagram-template-preview">
   <div className="admin-panel-heading"><h2 id="instagram-template-preview"><Instagram size={16}/>Image preview</h2><span>{width} × {height} · JPG</span></div>
   <div className="admin-instagram-preview-body"><div className="admin-instagram-preview-card"><canvas ref={canvasRef} width={width} height={height} role="img" aria-label={['The Cricket Lens '+spec.label,title,message].filter(Boolean).join('. ')} style={{display:'block',width:'100%',height:'auto',aspectRatio:width+' / '+height}}>Your browser does not support this graphic preview.</canvas></div></div>
  </section>
 </div>
}
