import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {CHAMPIONS_SQL,COUNTRY_RANKINGS_SQL,recognitionWindow,type ChampionRow,type CountryRanking} from '../lib/quiz-recognition';
import {scorecardText} from '../lib/quiz-scorecard';
import {MODERATE_QUIZ_RESULT_SQL,COMPLETED_QUIZZES_SQL} from '../lib/quiz-admin-report-sql';
import {OVERALL_RANKING_SQL} from '../lib/quiz-hub-rules';
test('period boundaries and scorecard copy',()=>{
 assert.deepEqual(recognitionWindow('2026-12-29'),{day:'2026-12-29',weekStart:'2026-12-28',from:'2026-11-02'});
 assert.match(scorecardText({score:8,total:10,answered:10,elapsedMs:41234,quizTitle:'World Cup History',ranked:true}),/8\/10 in 41.2s in World Cup History/);
});
test('champions and country rankings exclude ineligible records',async()=>{
 const db=new PGlite();
 try{
  for(const path of ['011_quiz_leaderboard','012_quiz_timing','013_quiz_catalog','014_quiz_practice','017_quiz_attempt_metadata','018_quiz_public_country'])await db.exec(await readFile(new URL('../db/'+path+'.sql',import.meta.url),'utf8'));
  let seq=0;
  const add=async({name,email,period,score,time=2000,code=null,hidden=false,complete=true,slug='daily'}:{name:string;email:string;period:string;score:number;time?:number;code?:string|null;hidden?:boolean;complete?:boolean;slug?:string})=>{
   await db.query(`INSERT INTO quiz_attempts(token_hash,quiz_slug,period,display_name,email,questions,score,elapsed_ms,completed_at,hidden,country_code,public_country_code)
   VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9,$10,'IN',$11)`,['test-'+(++seq),slug,period,name,email,JSON.stringify(Array(10).fill({})),score,time,complete?period+'T12:00:00Z':null,hidden,code]);
  };
  const p='2026-12-27';
  await add({name:'Player A',email:'a@example.invalid',period:p,score:8,time:2000,code:'IN'});
  await add({name:'Player B',email:'b@example.invalid',period:p,score:8,time:3000,code:'AU'});
  await add({name:'Player A',email:'a@example.invalid',period:'2026-12-26',score:9,code:'IN'});
  await add({name:'Player B',email:'b@example.invalid',period:'2026-12-26',score:7,code:null});
  await add({name:'Private winner',email:'c@example.invalid',period:'2026-12-25',score:9});
  await add({name:'Hidden player',email:'hidden@example.invalid',period:p,score:10,code:'IN',hidden:true});
  await add({name:'Guest player',email:'123@quiz-guest.invalid',period:p,score:10,code:'IN'});
  await add({name:'Incomplete player',email:'incomplete@example.invalid',period:p,score:10,complete:false,code:'IN'});
  await add({name:'Zero player',email:'zero@example.invalid',period:'2026-12-24',score:0});
  await add({name:'Current day',email:'day@example.invalid',period:'2026-12-29',score:10,code:'NZ'});
  await add({name:'Current week',email:'week@example.invalid',period:'2026-12-28',score:10,code:'NZ'});
  const window=recognitionWindow('2026-12-29');
  const {rows}=await db.query<ChampionRow>(CHAMPIONS_SQL,[window.day,window.weekStart,window.from]);
  assert.deepEqual(rows.filter(r=>r.kind==='daily').map(r=>[r.period_start,r.display_name]),[['2026-12-28','Current week'],[p,'Player A'],['2026-12-26','Player A'],['2026-12-25','Private winner']]);
  assert.deepEqual(rows.filter(r=>r.kind==='weekly').map(r=>[r.period_start,r.period_end,r.display_name,r.score]),[['2026-12-21','2026-12-27','Player A',17]]);
  const countries=(await db.query<CountryRanking>(COUNTRY_RANKINGS_SQL)).rows;
  assert.deepEqual(countries.map(r=>[r.country_code,r.players,r.score]),[['NZ',2,20],['IN',1,17],['AU',1,8]]);
  assert.deepEqual(countries[1].rows,[{rank:1,display_name:'Player A',score:17,total:20,quizzes_played:2}]);
  assert.doesNotMatch(JSON.stringify({rows,countries}),/@example|token_hash|ip_address|Hidden player|Guest player|Incomplete player/);
  // Admin hide/show uses the same SQL as production. Champion, country and overall scores
  // must immediately reflect visibility while the full completed result remains in the report.
  const id=(await db.query<{id:string}>("SELECT id FROM quiz_attempts WHERE display_name='Player A' AND period=$1",[p])).rows[0].id;
  assert.equal((await db.query(MODERATE_QUIZ_RESULT_SQL,[true,id])).rows.length,1);
  const hiddenChampions=(await db.query<ChampionRow>(CHAMPIONS_SQL,[window.day,window.weekStart,window.from])).rows;
  assert.equal(hiddenChampions.find(r=>r.kind==='daily'&&r.period_start===p)?.display_name,'Player B');
  assert.equal(hiddenChampions.find(r=>r.kind==='weekly')?.display_name,'Player B');
  assert.equal((await db.query<CountryRanking>(COUNTRY_RANKINGS_SQL)).rows.find(r=>r.country_code==='IN')?.score,9);
  assert.equal((await db.query<{display_name:string;score:number}>(OVERALL_RANKING_SQL)).rows.find(r=>r.display_name==='Player A')?.score,9);
  assert.deepEqual((await db.query<{visibility:string;score:number}>(COMPLETED_QUIZZES_SQL+' SELECT visibility,score FROM completed WHERE id=$1',[id])).rows,[{visibility:'Hidden',score:8}]);
  assert.equal((await db.query(MODERATE_QUIZ_RESULT_SQL,[false,id])).rows.length,1);
  assert.equal((await db.query<ChampionRow>(CHAMPIONS_SQL,[window.day,window.weekStart,window.from])).rows.find(r=>r.kind==='daily'&&r.period_start===p)?.display_name,'Player A');
  assert.equal((await db.query<CountryRanking>(COUNTRY_RANKINGS_SQL)).rows.find(r=>r.country_code==='IN')?.score,17);
  assert.deepEqual((await db.query<{visibility:string;score:number}>(COMPLETED_QUIZZES_SQL+' SELECT visibility,score FROM completed WHERE id=$1',[id])).rows,[{visibility:'Public',score:8}]);
  for(const name of ['Guest player','Incomplete player']){
   const other=(await db.query<{id:string}>('SELECT id FROM quiz_attempts WHERE display_name=$1',[name])).rows[0].id;
   assert.equal((await db.query(MODERATE_QUIZ_RESULT_SQL,[false,other])).rows.length,0);
  }
 }finally{await db.close()}
});
