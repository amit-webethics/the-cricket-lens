import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {BANK_CANDIDATES_SQL,BANK_INSERT_SQL} from '../lib/quiz-bank-generator-sql';
import {COMPLETED_QUIZZES_SQL} from '../lib/quiz-admin-report-sql';
import {quizVisitor} from '../lib/quiz-visitor';
test('visitor metadata accepts valid network headers and rejects malformed values',()=>{
 assert.deepEqual(quizVisitor(new Headers({'x-vercel-forwarded-for':'203.0.113.7','x-vercel-ip-country':'in'})),{ip:'203.0.113.7',country:'IN'});
 assert.deepEqual(quizVisitor(new Headers({'x-real-ip':'2001:db8::1','x-vercel-ip-country':'GB'})),{ip:'2001:db8::1',country:'GB'});
 assert.deepEqual(quizVisitor(new Headers({'x-vercel-forwarded-for':'not an ip','x-vercel-ip-country':'fake'})),{ip:null,country:null});
});
test('record-derived questions are source-linked, four-choice and nonduplicating',async()=>{
 const db=new PGlite();
 try{
  await db.exec(await readFile(new URL('../db/008_cricket_records.sql',import.meta.url),'utf8'));
  await db.exec(await readFile(new URL('../db/011_quiz_leaderboard.sql',import.meta.url),'utf8'));
  await db.exec(await readFile(new URL('../db/013_quiz_catalog.sql',import.meta.url),'utf8'));
  const rows=Array.from({length:16},(_,i)=>[['Alpha','Bravo','Charlie','Delta','Echo','Foxtrot','Golf','Hotel','India','Juliet','Kilo','Lima','Mike','November','Oscar','Papa'][i]+' Player','12','12',String(200-i*10),'100']);
  await db.query("INSERT INTO cricket_record_datasets(stats_type,match_type,record_year,headers,rows) VALUES('mostRuns',1,2024,$1,$2)",[JSON.stringify(['Batter','M','I','R','SR']),JSON.stringify(rows)]);
  const candidates=await db.query<{prompt:string;options:string[];correct:number;source:string}>(BANK_CANDIDATES_SQL+' SELECT prompt,options,correct,source FROM eligible');
  assert.ok(candidates.rows.length>=8);
  for(const c of candidates.rows){assert.equal(new Set(c.options).size,4);assert.ok(c.correct>=0&&c.correct<4);assert.match(c.source,/year=2024/)}
  const first=await db.query<{added:number}>(BANK_INSERT_SQL,[8,8]);assert.equal(first.rows[0].added,8);
  const second=await db.query<{added:number}>(BANK_INSERT_SQL,[8,8]);assert.equal(second.rows[0].added,0);
  const third=await db.query<{added:number}>(BANK_INSERT_SQL,[2,10]);assert.equal(third.rows[0].added,2);
  const unique=await db.query<{total:number;unique:number}>('SELECT count(*)::int AS total,count(DISTINCT lower(btrim(prompt)))::int AS unique FROM quiz_bank');assert.deepEqual(unique.rows[0],{total:10,unique:10});
 }finally{await db.close()}
});
test('completed report includes private, public, hidden and legacy practice without exposing identity tokens',async()=>{
 const db=new PGlite();
 try{
  for(const file of ['011_quiz_leaderboard.sql','012_quiz_timing.sql','013_quiz_catalog.sql','014_quiz_practice.sql','017_quiz_attempt_metadata.sql'])await db.exec(await readFile(new URL('../db/'+file,import.meta.url),'utf8'));
  const q=JSON.stringify(Array.from({length:10},(_,i)=>({id:String(i)})));
  for(const [name,email,hidden,done] of [['Guest','a@quiz-guest.invalid',true,true],['Public Player','b@quiz-player.invalid',false,true],['Hidden Player','c@quiz-player.invalid',true,true],['Unfinished','d@quiz-guest.invalid',true,false]] as const){
   await db.query("INSERT INTO quiz_attempts(token_hash,quiz_slug,period,display_name,email,questions,score,completed_at,hidden,elapsed_ms,country_code,ip_address) VALUES($1,'daily','2024-01-01',$2,$3,$4,4,CASE WHEN $5 THEN now() ELSE NULL END,$6,12000,'IN','203.0.113.7')",[email,name,email,q,done,hidden]);
  }
  await db.query("INSERT INTO quiz_practice_attempts(token_hash,questions,seconds_per_question,completed_at,result) VALUES('legacy',$1,10,now(),$2)",[q,JSON.stringify({score:3,total:10,elapsedMs:15000})]);
  const r=await db.query<{display_name:string;visibility:string;ip_address:string|null}>(COMPLETED_QUIZZES_SQL+' SELECT * FROM completed ORDER BY visibility,display_name');
  assert.equal(r.rows.length,4);assert.equal(r.rows.filter(x=>x.display_name==='Anonymous').length,2);
  assert.deepEqual(r.rows.map(x=>x.visibility).sort(),['Hidden','Private','Private','Public']);
  assert.equal(r.rows.filter(x=>x.ip_address==='203.0.113.7').length,3);assert.ok(!('email' in r.rows[0]));assert.ok(!('token_hash' in r.rows[0]));
 }finally{await db.close()}
});
