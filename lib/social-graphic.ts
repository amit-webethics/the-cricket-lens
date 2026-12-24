// Browser-only canvas renderer. No upload, AI credits, or database writes.
export type GraphicKind = 'quiz' | 'fact' | 'record' | 'news' | 'announcement';
export type GraphicFormat = 'feed' | 'square' | 'story';
export const GRAPHIC_FORMATS = {feed:{width:1080,height:1350},square:{width:1080,height:1080},story:{width:1080,height:1920}} as const;
export const GRAPHIC_KINDS = {
  quiz:{label:'CRICKET QUIZ',accent:'#F9CF54',cta:'PLAY THE QUIZ',path:'/quizzes/daily/',campaign:'daily_quiz'},
  fact:{label:'DID YOU KNOW?',accent:'#91E4E5',cta:'EXPLORE CRICKET HISTORY',path:'/legends/',campaign:'cricket_facts'},
  record:{label:'CRICKET RECORDS',accent:'#FBC277',cta:'EXPLORE THE RECORDS',path:'/records/',campaign:'cricket_records'},
  news:{label:'CRICKET NEWS',accent:'#A8D3FF',cta:'READ MORE',path:'/news/',campaign:'cricket_news'},
  announcement:{label:'THE CRICKET LENS',accent:'#D9DEFF',cta:'EXPLORE MORE',path:'/',campaign:'cricket_social'}
} as const;
export const PROMOTION_WEEK = [
  {day:'Day 1',time:'19:00 IST',kind:'quiz',title:'Think you know cricket?',message:'10 questions. Beat the clock. Challenge a friend.\nPlay today’s free daily challenge.',note:'Daily challenge launch'},
  {day:'Day 2',time:'12:30 IST',kind:'fact',title:'A remarkable World Cup final spell',message:'Sunil Narine took 3/9 in the 2012 men’s T20 World Cup final.',note:'Cricket history'},
  {day:'Day 3',time:'19:00 IST',kind:'quiz',title:'Who hit 54 not out in the 2009 men’s T20 World Cup final?',message:'A. Younis Khan\nB. Shoaib Malik\nC. Kamran Akmal\nD. Shahid Afridi',note:'Trivia teaser'},
  {day:'Day 4',time:'12:30 IST',kind:'record',title:'How well do you know the record books?',message:'Explore batting, bowling and team records. Which statistic surprises you most?',note:'Records discovery'},
  {day:'Day 5',time:'19:00 IST',kind:'news',title:'Catch up on cricket',message:'Explore the latest cricket headlines, stories and match analysis on The Cricket Lens.',note:'Latest news roundup'},
  {day:'Day 6',time:'12:30 IST',kind:'fact',title:'A memorable 85 not out',message:'Marlon Samuels scored an unbeaten 85 in the 2016 men’s T20 World Cup final.',note:'Iconic innings'},
  {day:'Day 7',time:'19:00 IST',kind:'quiz',title:'Challenge your friends!',message:'Can you beat their score? Play the daily cricket challenge and share your result.',note:'Quiz and share challenge'},
] as const satisfies ReadonlyArray<{day:string,time:string,kind:GraphicKind,title:string,message:string,note:string}>;

export const WIDTH = 1080;
export function graphicKindForContent(kind?:string):GraphicKind { return kind==='quiz'?'quiz':kind==='news'?'news':'announcement'; }
export function shortenGraphicText(value:string,limit:number):string {
  const clean=value.trim().replace(/\s+/g,' ');
  if(clean.length<=limit)return clean;
  const clipped=clean.slice(0,limit-1); const boundary=clipped.lastIndexOf(' ');
  return (boundary>limit*0.65?clipped.slice(0,boundary):clipped).trimEnd()+'…';
}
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


export function renderSocialGraphic(canvas: HTMLCanvasElement, kind:GraphicKind, title:string, message:string, brand:string, ctaOverride?:string) {
  const ctx=canvas.getContext('2d');
  if(!ctx)return false;
  const style=GRAPHIC_KINDS[kind];
  const height=canvas.height;
  const story=height===GRAPHIC_FORMATS.story.height;
  const square=height===GRAPHIC_FORMATS.square.height;
  const safeTop=story?250:34;
  const safeBottom=story?height-250:height-30;
  const panelY=safeTop+170, panelBottom=safeBottom-68;
  const labelY=panelY+64;
  const bodyTop=panelY+124, bodyBottom=panelBottom-146;
  const bodyHeight=bodyBottom-bodyTop;
  ctx.resetTransform();ctx.clearRect(0,0,WIDTH,height);
  ctx.fillStyle='#f6f5f1';ctx.fillRect(0,0,WIDTH,height);
  ctx.save();ctx.translate(0,safeTop-12);drawLogo(ctx);ctx.restore();
  const gradient=ctx.createLinearGradient(40,panelY,1040,panelBottom);
  gradient.addColorStop(0,brandTone(brand));gradient.addColorStop(1,'#10182a');
  ctx.save();ctx.beginPath();ctx.roundRect(42,panelY,996,panelBottom-panelY,36);ctx.clip();
  ctx.fillStyle=gradient;ctx.fillRect(42,panelY,996,panelBottom-panelY);
  ctx.strokeStyle='rgba(255,255,255,.075)';ctx.lineWidth=2;
  for(const r of [230,300,370,440,510]) {ctx.beginPath();ctx.arc(1060,panelBottom,r,0,Math.PI*2);ctx.stroke();}
  ctx.fillStyle=style.accent;ctx.fillRect(82,panelY+32,6,68);
  ctx.font=`700 ${square?32:36}px ${FONT}`;ctx.textAlign='left';ctx.textBaseline='middle';
  ctx.fillText(style.label,104,labelY);
  const cleanTitle=title.trim(),cleanBody=message.trim();
  const choices=kind==='quiz'&&cleanBody.split(/\n/).filter(Boolean).length===4&&cleanBody.split(/\n/).filter(Boolean).every((line,i)=>line.startsWith(String.fromCharCode(65+i)+'. '));
  let valid=true;
  if(choices&&cleanTitle){
    const options=cleanBody.split(/\n/).filter(Boolean);
    const optionGap=12,rowHeight=square?64:story?100:78;
    const optionsHeight=rowHeight*4+optionGap*3;
    const h=fitText(ctx,cleanTitle,700,square?62:story?78:72,32,824,bodyHeight-optionsHeight-20,1.12);
    const optionLayouts=options.map(o=>fitText(ctx,o.slice(3),600,42,26,690,rowHeight-12,1.1));
    valid=!!h&&optionLayouts.every(Boolean);
    if(valid&&h){
      drawText(ctx,h,bodyTop+(bodyHeight-optionsHeight-18-h.height)/2,'#fff');
      const y=bodyBottom-optionsHeight;
      options.forEach((o,i)=>{
        const top=y+i*(rowHeight+optionGap);
        ctx.fillStyle='rgba(255,255,255,.105)';ctx.beginPath();ctx.roundRect(100,top,880,rowHeight,14);ctx.fill();
        ctx.fillStyle=style.accent;ctx.font=`700 37px ${FONT}`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(o[0],147,top+rowHeight/2);
        const l=optionLayouts[i]!;ctx.font=l.font;ctx.fillStyle='#fff';ctx.textAlign='left';l.lines.forEach((line,j)=>ctx.fillText(line,196,top+(rowHeight-l.height)/2+(j+.5)*l.lineHeight));
      });
    }
  }else{
    const both=!!cleanTitle&&!!cleanBody;
    const spacing=both?26:0;
    const heading=cleanTitle?fitText(ctx,cleanTitle,700,square?72:story?96:86,30,830,both?Math.floor((bodyHeight-spacing)*.59):bodyHeight,1.13):null;
    const body=cleanBody?fitText(ctx,cleanBody,500,square?43:story?56:50,26,828,both?Math.floor((bodyHeight-spacing)*.41):bodyHeight,1.3):null;
    valid=(!cleanTitle||!!heading)&&(!cleanBody||!!body);
    if(valid){
      const total=(heading?.height||0)+(body?.height||0)+spacing;
      const top=bodyTop+(bodyHeight-total)/2;
      if(heading)drawText(ctx,heading,top,'#fff');
      if(body)drawText(ctx,body,top+(heading?.height||0)+spacing,'#e4edfb');
    }
  }
  const cta=ctaOverride||style.cta;
  ctx.fillStyle=style.accent;ctx.beginPath();ctx.roundRect(100,panelBottom-114,880,76,20);ctx.fill();
  ctx.font=`700 32px ${FONT}`;ctx.fillStyle='#10182a';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(cta,WIDTH/2,panelBottom-76,810);
  ctx.restore();
  ctx.font=`600 31px ${FONT}`;ctx.fillStyle=DARK;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('thecriclens.com  •  @the.criclens',WIDTH/2,safeBottom-30);
  return valid;
}
