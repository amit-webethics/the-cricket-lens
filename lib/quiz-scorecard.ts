export type ScorecardInput={score:number;total:number;answered:number;elapsedMs:number|null;quizTitle:string;ranked:boolean;date?:string};
export function scorecardText({score,total,elapsedMs,quizTitle}:ScorecardInput){
 const time=elapsedMs===null?'':' in '+(elapsedMs/1000).toFixed(1)+'s';
 return 'I scored '+score+'/'+total+time+' in '+quizTitle+' on The Cricket Lens. Can you beat my score?';
}
// Original, editorial-style graphic. No third-party photos, logos, private identifiers or personal data.
export function scorecardCanvas(input:ScorecardInput){
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;
 const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Unable to create scorecard');
 const {score,total,answered,elapsedMs,quizTitle,ranked,date}=input;
 const accuracy=total?Math.round(score/total*100):0;
 const gradient=ctx.createLinearGradient(0,0,1080,1350);
 gradient.addColorStop(0,'#143f34');gradient.addColorStop(1,'#081f25');ctx.fillStyle=gradient;ctx.fillRect(0,0,1080,1350);
 ctx.strokeStyle='#84a998';ctx.lineWidth=2;ctx.strokeRect(42,42,996,1266);
 // Subtle original cricket pitch linework.
 ctx.save();ctx.globalAlpha=.11;ctx.strokeStyle='#f0f2db';ctx.lineWidth=7;
 ctx.strokeRect(860,-40,145,420);ctx.beginPath();ctx.moveTo(830,92);ctx.lineTo(1035,92);ctx.moveTo(830,330);ctx.lineTo(1035,330);ctx.stroke();ctx.restore();
 const gold='#e5cb82',white='#f8faf4',muted='#b6cfc4';
 const text=(value:string,x:number,y:number,size:number,color=white,weight='600',max=900)=>{
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=weight+' '+size+'px Inter, Arial, sans-serif';ctx.fillStyle=color;ctx.fillText(value,x,y,max);
 };
 const tile=(x:number,y:number,label:string,value:string)=>{
  ctx.fillStyle='#ffffff12';ctx.fillRect(x,y,290,145);ctx.strokeStyle='#ffffff24';ctx.lineWidth=2;ctx.strokeRect(x,y,290,145);
  text(value,x+145,y+53,45,white,'700',260);text(label,x+145,y+108,25,muted,'500',260);
 };
 ctx.fillStyle=gold;ctx.fillRect(72,90,936,7);
 text('THE CRICKET LENS',540,160,45,white,'700');
 text(quizTitle,540,260,49,white,'700',920);
 text(date?date+'  •  IST':ranked?'LEADERBOARD RESULT':'PERSONAL RESULT',540,322,26,gold,'600');
 text(score+'/'+total,540,540,222,white,'700',875);
 text(accuracy===100?'PERFECT INNINGS':accuracy>=80?'CRICKET EXPERT':accuracy>=50?'GOOD INNINGS':'KEEP PRACTISING',540,700,43,gold,'700');
 tile(75,785,'ACCURACY',accuracy+'%');tile(395,785,'TIME',elapsedMs===null?'—':(elapsedMs/1000).toFixed(1)+'s');tile(715,785,'ANSWERED',answered+'/'+total);
 text('Can you beat my score?',540,1020,52,white,'700');
 ctx.fillStyle=gold;ctx.fillRect(150,1100,780,98);
 text('PLAY FREE  •  CRICKET QUIZZES',540,1149,34,'#102d26','700',730);
 text('thecriclens.com/quizzes',540,1241,34,white,'600');
 return canvas;
}
export function scorecardFile(input:ScorecardInput){
 const data=scorecardCanvas(input).toDataURL('image/png');
 const raw=atob(data.slice(data.indexOf(',')+1));const bytes=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 return new File([bytes],'the-cricket-lens-quiz-scorecard.png',{type:'image/png'});
}
