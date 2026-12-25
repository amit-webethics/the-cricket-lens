import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import {uniqueQuizCards,rapidSelection,playerIdentity,RAPID_FIRE,OVERALL_RANKING_SQL,questionSetKey} from '../lib/quiz-hub-rules';
import {getOrCreatePlayerId,PLAYER_ID_KEY} from '../lib/quiz-player-identity';
import {quizDisplayDetails} from '../lib/quiz-public-details';
test('public quiz display cache preserves date, duration and count without answer data',()=>{
 const quiz={slug:'daily',title:'Daily',topic:'Cricket',difficulty:'Mixed',description:'Test',questions:[{id:'q1',prompt:'Question?',options:['A','B'],correct:1,source:'Source',explanation:'Answer'}]};
 const details=quizDisplayDetails({quiz,period:'2026-12-25',durationSeconds:100});
 assert.deepEqual(details,{quiz:{slug:'daily',title:'Daily',topic:'Cricket',difficulty:'Mixed',description:'Test'},questionCount:1,period:'2026-12-25',durationSeconds:100});
 assert.ok(!('questions' in details.quiz));
});
test('quiz cards remove duplicate slug, title and question set, independent of order',()=>{
 const q=(slug:string,title:string,ids:string[])=>({slug,title,questions:ids.map(id=>({id}))});
 const cards=uniqueQuizCards([q('a','Cricket History',['1','2']),q('a','Other',['3','4']),q('b',' cricket  history ',['3','4']),q('c','Other',['2','1']),q('d','IPL',['3','4'])]);
 assert.deepEqual(cards.map(x=>x.slug),['a','d']);
});
test('Rapid Fire allows ten seconds per question across its overall timer',()=>{
 assert.equal(RAPID_FIRE.count,10);
 assert.equal(RAPID_FIRE.durationSeconds,100);
 assert.equal(RAPID_FIRE.durationSeconds/RAPID_FIRE.count,10);
 assert.match(RAPID_FIRE.description,/100 seconds/);
});
test('Rapid Fire selection is stable, distinct from an existing quiz and contains ten unique questions',()=>{
 const bank=Array.from({length:32},(_,i)=>({id:String(i)}));
 const original=rapidSelection(bank,[]),alternative=rapidSelection(bank,[original]);
 assert.equal(original.length,RAPID_FIRE.count);assert.equal(new Set(original.map(q=>q.id)).size,RAPID_FIRE.count);
 assert.notEqual(questionSetKey(original),questionSetKey(alternative));
 assert.deepEqual(alternative,rapidSelection([...bank].reverse(),[original]));
 assert.deepEqual(rapidSelection(bank.slice(0,5),[]),[]);
});
test('player identifier is stable for a browser, private, and distinct from a same-name player',()=>{
 const map=new Map<string,string>();const storage={getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>{map.set(k,v)}};
 const first=getOrCreatePlayerId(storage,()=>new Uint8Array(32).fill(1));
 assert.equal(first,map.get(PLAYER_ID_KEY));assert.equal(getOrCreatePlayerId(storage,()=>new Uint8Array(32).fill(2)),first);
 assert.notEqual(playerIdentity(first),playerIdentity('02'.repeat(32)));assert.ok(!playerIdentity(first).includes(first));assert.throws(()=>playerIdentity('bad'));
});
test('real PostgreSQL aggregation totals different quizzes and daily rounds; excludes guests, hidden and unfinished attempts, not merging same names',async()=>{
 const pg=new PGlite();
 try{
  for(const path of ['011_quiz_leaderboard.sql','012_quiz_timing.sql','013_quiz_catalog.sql'])await pg.exec(readFileSync(new URL('../db/'+path,import.meta.url),'utf8'));
  const A=playerIdentity('aa'.repeat(32)),B=playerIdentity('bb'.repeat(32));
  const qs=JSON.stringify(Array.from({length:10},(_,i)=>({id:String(i)})));
  let serial=0;
  async function attempt(slug:string,period:string,email:string,name:string,score:number|null,hidden:boolean,completed:boolean,time:number){
   await pg.query('INSERT INTO quiz_attempts(token_hash,quiz_slug,period,display_name,email,questions,score,hidden,completed_at,elapsed_ms) VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9,$10)',[String(++serial),slug,period,name,email,qs,score,hidden,completed?new Date(Date.UTC(2026,11,24,0,0,serial)).toISOString():null,time]);
  }
  await attempt('daily','2026-12-23',A,'Amit',8,false,true,30000);
  await attempt('ipl','all-time',A,'Amit',7,false,true,20000);
  await attempt('quick-play','all-time',A,'Amit Latest',9,false,true,10000);
  await attempt('daily','2026-12-24',B,'Amit Latest',5,false,true,10000);
  await attempt('guest','all-time','x@quiz-guest.invalid','Guest',10,false,true,1);
  await attempt('hidden','all-time',A,'Hidden',10,true,true,1);
  await attempt('unfinished','all-time',B,'Unfinished',null,false,false,1);
  const {rows}=await pg.query(OVERALL_RANKING_SQL);
  assert.deepEqual(rows,[{display_name:'Amit Latest',score:24,total:30,quizzes_played:3,rank:1},{display_name:'Amit Latest',score:5,total:10,quizzes_played:1,rank:2}]);
  await assert.rejects(attempt('ipl','all-time',A,'Amit',10,false,true,1),/duplicate key/);
 }finally{await pg.close()}
});
