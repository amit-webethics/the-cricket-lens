import test from 'node:test';
import assert from 'node:assert/strict';
import {recordsEnvironmentDiagnostics} from '../lib/cricket-records/environment';
test('runtime fingerprints compare pooled and direct targets without revealing credentials',()=>{
 const names=['RAPIDAPI_RECORDS_KEY','RAPIDAPI_KEY','DATABASE_URL'] as const;
 const saved=names.map(n=>process.env[n]);
 try{
  process.env.RAPIDAPI_RECORDS_KEY=' example-secret ';
  process.env.RAPIDAPI_KEY='fallback';
  process.env.DATABASE_URL='postgresql://user:password@ep-test-pooler.example.com/db?sslmode=require';
  const a=recordsEnvironmentDiagnostics();
  process.env.DATABASE_URL='postgresql://other:different@ep-test.example.com/db';
  const b=recordsEnvironmentDiagnostics();
  assert.equal(a.databaseTargetFingerprint,b.databaseTargetFingerprint);
  assert.equal(a.apiKeyFingerprint,b.apiKeyFingerprint);
  assert.equal(a.apiKeySource,'RAPIDAPI_RECORDS_KEY');
  assert.equal(a.apiKeyFingerprint?.length,16);
  assert.ok(!JSON.stringify(a).includes('example-secret'));
  assert.ok(!JSON.stringify(a).includes('password'));
 }finally{
  names.forEach((n,i)=>{if(saved[i]===undefined)delete process.env[n];else process.env[n]=saved[i];});
 }
});
