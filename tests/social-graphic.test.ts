import {test} from 'node:test';
import assert from 'node:assert/strict';
import {GRAPHIC_FORMATS,GRAPHIC_KINDS,PROMOTION_WEEK,graphicKindForContent,shortenGraphicText,renderSocialGraphic} from '../lib/social-graphic';

test('all export formats are exact feed, square and story dimensions',()=>{
 assert.deepEqual(GRAPHIC_FORMATS,{feed:{width:1080,height:1350},square:{width:1080,height:1080},story:{width:1080,height:1920}});
 assert.equal(graphicKindForContent('quiz'),'quiz');assert.equal(graphicKindForContent('news'),'news');
 assert.equal(graphicKindForContent('article'),'announcement');
});
test('seven ready-to-edit drafts have distinct slots and valid campaign destinations',()=>{
 assert.equal(PROMOTION_WEEK.length,7);
 assert.equal(new Set(PROMOTION_WEEK.map(p=>p.day)).size,7);
 for(const p of PROMOTION_WEEK){assert.ok(p.title.length<=160);assert.ok(p.message.length<=300);assert.ok(GRAPHIC_KINDS[p.kind].path.startsWith('/'));assert.ok(p.time.endsWith('IST'));}
});
test('long CMS titles retain a bounded, readable headline',()=>{
 const title='A detailed cricket story '.repeat(20);
 const clipped=shortenGraphicText(title,160);
 assert.ok(clipped.length<=160);assert.ok(clipped.endsWith('…'));
 assert.equal(shortenGraphicText('  India  cricket   news  ',160),'India cricket news');
});
test('every weekly draft renders within all three canvas sizes with no off-canvas text',()=>{
 // A deterministic canvas surrogate checks sizing and text layout; browser export is separate.
 class FakePath{constructor(_path:string){}}
 Object.assign(globalThis,{Path2D:FakePath});
 for(const dims of Object.values(GRAPHIC_FORMATS)) for(const post of PROMOTION_WEEK){
  const calls:{text:string,x:number,y:number,maxWidth?:number}[]=[];
  const noop=()=>{};
  const context={font:'',textAlign:'left',textBaseline:'middle',
   measureText(text:string){return {width:Array.from(text).length*(Number(this.font.match(/(\d+)px/)?.[1])||32)*.57}},
   fillText(text:string,x:number,y:number,maxWidth?:number){calls.push({text,x,y,maxWidth})},
   resetTransform:noop,clearRect:noop,fillRect:noop,save:noop,restore:noop,translate:noop,scale:noop,stroke:noop,beginPath:noop,roundRect:noop,fill:noop,arc:noop,clip:noop,
   createLinearGradient:()=>({addColorStop:noop})
  };
  const canvas={width:dims.width,height:dims.height,getContext:()=>context} as unknown as HTMLCanvasElement;
  assert.equal(renderSocialGraphic(canvas,post.kind,post.title,post.message,'#0a60c4'),true,post.note+' '+dims.height);
  assert.ok(calls.every(c=>c.x>=0&&c.x<=dims.width&&c.y>=0&&c.y<=dims.height));
  assert.ok(calls.some(c=>c.text.includes('thecriclens.com')));
 }
});
