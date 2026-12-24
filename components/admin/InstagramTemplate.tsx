'use client';

import {useEffect, useRef, useState} from 'react';
import {Download, ExternalLink, Facebook, Instagram} from 'lucide-react';
import {FACEBOOK_PAGE_COMPOSER, trackedPromotionUrl} from '../../lib/social-promotion';

const WIDTH = 1080;
const HEIGHT = 1350;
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
const FONT = 'Inter, Arial, sans-serif';
const DARK = '#142a33';
const RED = '#c71932';

type TextLayout = {lines: string[]; font: string; lineHeight: number; height: number};

function textLines(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  for (const paragraph of text.split(/\r?\n/)) {
    if (!paragraph.trim()) { lines.push(''); continue; }
    let line = '';
    for (const word of paragraph.trim().split(/\s+/)) {
      // Break long words too, so URLs or unspaced text cannot overflow.
      const pieces: string[] = [];
      let piece = '';
      for (const character of Array.from(word)) {
        if (piece && ctx.measureText(piece + character).width > width) {
          pieces.push(piece);
          piece = '';
        }
        piece += character;
      }
      if (piece) pieces.push(piece);
      pieces.forEach((part, index) => {
        const candidate = line ? line + (index === 0 ? ' ' : '') + part : part;
        if (line && ctx.measureText(candidate).width > width) {
          lines.push(line);
          line = part;
        } else {
          line = candidate;
        }
      });
    }
    if (line) lines.push(line);
  }
  return lines;
}

function fitText(ctx: CanvasRenderingContext2D, text: string, weight: number, maximum: number, minimum: number, width: number, height: number, leading: number): TextLayout | null {
  for (let size = maximum; size >= minimum; size -= 2) {
    const font = `${weight} ${size}px ${FONT}`;
    ctx.font = font;
    const lines = textLines(ctx, text.trim(), width);
    const lineHeight = Math.ceil(size * leading);
    if (lines.length * lineHeight <= height && lines.every(line => ctx.measureText(line).width <= width)) {
      return {lines, font, lineHeight, height: lines.length * lineHeight};
    }
  }
  return null;
}

// The camera and red cricket ball are the site's existing Header logo paths,
// rendered at full resolution rather than captured from a thumbnail.
function drawLogo(ctx: CanvasRenderingContext2D) {
  ctx.save();
  ctx.translate(72, 54);
  ctx.scale(1.12, 1.12);
  ctx.lineJoin = 'round';
  ctx.lineWidth = 6;
  ctx.strokeStyle = DARK;
  ctx.stroke(new Path2D('M10 28h17l8-12h30l9 12h16a7 7 0 0 1 7 7v42a7 7 0 0 1-7 7H10a7 7 0 0 1-7-7V35a7 7 0 0 1 7-7Z'));
  ctx.fillStyle = DARK;
  ctx.beginPath();
  ctx.roundRect(17, 20, 15, 8, 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(50, 54, 28, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = RED;
  ctx.beginPath(); ctx.arc(50, 54, 23, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke(new Path2D('M36 34c9 14 18 23 33 28M31 41c9 14 18 23 33 28'));
  ctx.lineWidth = 1.7;
  ctx.stroke(new Path2D('M40 40l-5 5m11 1-5 5m11 1-5 5m11 1-5 5m11 1-5 5'));
  ctx.restore();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `700 41px ${FONT}`;
  ctx.fillStyle = DARK;
  ctx.fillText('The Cricket', 206, 89);
  ctx.fillStyle = RED;
  ctx.fillText('Lens', 206, 136);
}

function brandTone(brand: string) {
  const color = /^#[0-9a-f]{6}$/i.test(brand) ? brand : '#33319c';
  const channels = color.slice(1).match(/../g)!.map(channel => parseInt(channel, 16));
  const base = [16, 22, 42];
  const blended = (weight: number) => channels.map((channel, i) => Math.round(channel * weight + base[i] * (1 - weight)));
  const luminance = (rgb: number[]) => rgb.map(channel => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  }).reduce((sum, channel, i) => sum + channel * [0.2126, 0.7152, 0.0722][i], 0);
  let weight = 0.55;
  while (luminance(blended(weight)) > 0.13) weight -= 0.05;
  return '#' + blended(weight).map(channel => channel.toString(16).padStart(2, '0')).join('');
}

function drawText(ctx: CanvasRenderingContext2D, layout: TextLayout, top: number, color: string) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.font = layout.font;
  layout.lines.forEach((line, i) => ctx.fillText(line, WIDTH / 2, top + (i + 0.5) * layout.lineHeight));
}

function renderTemplate(canvas: HTMLCanvasElement, title: string, message: string) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  const brand = getComputedStyle(document.body).getPropertyValue('--brand').trim();
  ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#f6f5f1';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.translate(0,(canvas.height-HEIGHT)/2);
  ctx.fillStyle = '#f6f5f1';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  drawLogo(ctx);

  const gradient = ctx.createLinearGradient(68, 214, 1010, 1260);
  gradient.addColorStop(0, brandTone(brand));
  gradient.addColorStop(1, '#10182a');
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(42, 208, 996, 1044, 32);
  ctx.clip();
  ctx.fillStyle = gradient;
  ctx.fillRect(42, 208, 996, 1044);

  // Subtle arcs echo the camera lens without competing with the post text.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.065)';
  ctx.lineWidth = 2;
  for (const radius of [260, 335, 410, 485]) {
    ctx.beginPath();
    ctx.arc(1040, 1240, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = RED;
  ctx.fillRect(100, 274, 76, 7);

  const hasTitle = !!title.trim();
  const hasMessage = !!message.trim();
  const both = hasTitle && hasMessage;
  const heading = hasTitle ? fitText(ctx, title, 700, 96, 30, 840, both ? 460 : 760, 1.13) : null;
  const body = hasMessage ? fitText(ctx, message, 500, both ? 54 : 72, 28, 840, both ? 300 : 760, 1.32) : null;
  const valid = (!hasTitle || !!heading) && (!hasMessage || !!body);
  if (valid) {
    const spacing = both ? 48 : 0;
    const totalHeight = (heading?.height || 0) + (body?.height || 0) + spacing;
    const start = 722 - totalHeight / 2;
    if (heading) drawText(ctx, heading, start, '#ffffff');
    if (body) drawText(ctx, body, start + (heading?.height || 0) + spacing, '#e5e8f6');
  }
  ctx.restore();

  ctx.font = `600 30px ${FONT}`;
  ctx.fillStyle = DARK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('thecriclens.com', WIDTH / 2, 1300);
  return valid;
}

export default function InstagramTemplate() {
  const [title, setTitle] = useState('');
  const [teaserIndex,setTeaserIndex]=useState(-1);const [copyNotice,setCopyNotice]=useState('');
  function loadTeaser(){const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());const start=Math.floor(Date.parse(day+'T00:00:00Z')/86400000);const i=teaserIndex<0?(Number.isFinite(start)?start%teasers.length:0):(teaserIndex+1)%teasers.length;const teaser=teasers[i];setTeaserIndex(i);setTitle(teaser.question);setMessage(teaser.choices.map((option,n)=>String.fromCharCode(65+n)+'. '+option).join('\n')+'\n\nPlay the full quiz at thecriclens.com');setError('');setCopyNotice('')}
  async function copyTeaserCaption(platform:'instagram'|'facebook'){
    const quiz = teaserIndex >= 0;
    const url = trackedPromotionUrl(quiz ? '/quizzes/daily/' : '/', platform, quiz ? 'daily_quiz' : 'cricket_social');
    const call = quiz
      ? (platform === 'instagram' ? 'Comment your answer and play today’s quiz via the link in bio or Story.' : 'Comment your answer and play today’s full quiz:')
      : (platform === 'instagram' ? 'Discover more cricket via the link in bio or Story.' : 'Explore more cricket on The Cricket Lens.');
    try {
      await navigator.clipboard.writeText([title,message,call,url,quiz ? '#CricketQuiz #TheCricketLens #Cricket' : '#TheCricketLens #Cricket'].filter(Boolean).join('\n\n'));
      setCopyNotice('Caption copied. Open the destination and paste it into your post.');
    } catch { setCopyNotice('Clipboard unavailable. Copy the text manually.'); }
  }
  const [format,setFormat]=useState<'feed'|'story'>('feed');
  const [message, setMessage] = useState('');
  const [fits, setFits] = useState(true);
  const [error, setError] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let active = true;
    const draw = () => {
      if (active && canvasRef.current) setFits(renderTemplate(canvasRef.current, title, message));
    };
    draw();
    // Redraw when the site's Inter font finishes loading.
    void document.fonts?.ready.then(draw);
    return () => { active = false; };
  }, [title, message, format]);

  function download() {
    setError('');
    const canvas = canvasRef.current;
    if (!canvas || !renderTemplate(canvas, title, message)) {
      setFits(false);
      return;
    }
    try {
      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/jpeg', 0.95);
      link.download = 'thecriclens-' + (title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || (message.trim() ? 'post' : 'blank-template')) + '.jpg';
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      setError('Unable to download the image. Please try again.');
    }
  }

  return <div className="admin-instagram-grid">
    <section className="admin-panel admin-form-panel" aria-labelledby="instagram-template-title">
      <div className="admin-panel-heading"><h2 id="instagram-template-title">Custom branded post</h2></div>
      <div className="admin-fields admin-instagram-fields">
        <div className="admin-button-row"><button type="button" className="admin-primary" onClick={loadTeaser}>{teaserIndex<0?'Generate today’s quiz teaser':'Generate another teaser'}</button>{teaserIndex>=0&&<button type="button" className="admin-secondary" onClick={()=>setCopyNotice('Answer: '+teasers[teaserIndex].answer)}>Show answer (admin only)</button>}</div>
        {(title.trim()||message.trim())&&<div className="admin-button-row"><button type="button" className="admin-secondary" onClick={()=>void copyTeaserCaption('instagram')}>Copy Instagram caption</button><button type="button" className="admin-secondary" onClick={()=>void copyTeaserCaption('facebook')}>Copy Facebook caption</button><a className="admin-secondary" href={FACEBOOK_PAGE_COMPOSER} target="_blank" rel="noopener noreferrer"><Facebook size={16} aria-hidden="true"/>Open Facebook Page <ExternalLink size={14} aria-hidden="true"/></a></div>}
        {copyNotice&&<p role="status" className="admin-help">{copyNotice}</p>}
        <label>Image format<select value={format} onChange={e=>setFormat(e.target.value as 'feed'|'story')}><option value="feed">Feed post (1080 × 1350)</option><option value="story">Story / Reel cover (1080 × 1920)</option></select></label>
        <label>Headline
          <textarea rows={3} maxLength={160} value={title} placeholder="e.g. How well do you know cricket?" onChange={event => {setTitle(event.target.value); setError('');}}/>
          <small className="admin-instagram-count">{title.length} / 160 characters</small>
        </label>
        <label>Supporting text (optional)
          <textarea rows={5} maxLength={300} value={message} placeholder="Add your quiz question, announcement or other message..." onChange={event => {setMessage(event.target.value); setError('');}}/>
          <small className="admin-instagram-count">{message.length} / 300 characters</small>
        </label>
        {!fits && <p className="admin-alert error" role="alert">The text is too long to fit comfortably. Shorten it or remove some line breaks.</p>}
        {error && <p className="admin-alert error" role="alert">{error}</p>}
        <div className="admin-button-row">
          <button type="button" className="admin-primary" disabled={!fits} onClick={download}><Download size={16} aria-hidden="true"/>Download {title.trim() || message.trim() ? 'image' : 'blank template'}</button>
          <button type="button" className="admin-secondary" disabled={!title && !message} onClick={() => {setTitle(''); setMessage(''); setError(''); setTeaserIndex(-1); setCopyNotice('');}}>Clear text</button>
        </div>
        <p className="admin-help">Your text is printed directly on the image. Download a finished post, or leave both fields empty to download a blank template.</p>
      </div>
    </section>
    <section className="admin-panel admin-form-panel" aria-labelledby="instagram-template-preview">
      <div className="admin-panel-heading"><h2 id="instagram-template-preview"><Instagram size={16} aria-hidden="true"/>Image preview</h2><span>1080 × {format==='story'?1920:1350} · JPG</span></div>
      <div className="admin-instagram-preview-body">
        <div className="admin-instagram-preview-card">
          <canvas ref={canvasRef} width={WIDTH} height={format==='story'?1920:HEIGHT} role="img" aria-label={['The Cricket Lens branded post', title, message].filter(Boolean).join('. ')} style={{display:'block', width:'100%', height:'auto', aspectRatio:format==='story'?'9 / 16':'4 / 5'}}>Your browser does not support the image preview.</canvas>
        </div>
      </div>
    </section>
  </div>;
}
