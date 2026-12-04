import test from 'node:test';
import assert from 'node:assert/strict';
import {selectProviderHeaders,providerErrorCode,recordsProviderProblem} from '../lib/cricket-records/provider';
test('provider diagnostics only capture approved headers',()=>{
 const h=new Headers({'cb-loc':'IN','x-ratelimit-requests-remaining':'82','x-rapidapi-key':'secret','authorization':'Bearer secret','x-request-id':'secret'});
 assert.deepEqual(selectProviderHeaders(h,'secret'),{'cb-loc':'IN','x-request-id':'[redacted]','x-ratelimit-requests-remaining':'82'});
});
test('HTTP 200 with embedded access denial is a provider error',()=>{
 const payload={code:403,message:'Access denied.'};
 assert.equal(providerErrorCode(payload),403);
 const result={httpStatus:200,headers:{},payload,validJson:true,providerCode:403,elapsedMs:5};
 assert.match(recordsProviderProblem(result,'secret','records')??'',/provider code 403/);
 assert.match(recordsProviderProblem(result,'secret','categories')??'',/Access denied/);
});
test('valid player test passes without requiring a database',()=>{
 const payload={headers:['Batter','R'],values:[{values:['25','Example','100']}]};
 assert.equal(recordsProviderProblem({httpStatus:200,headers:{},payload,validJson:true,providerCode:null,elapsedMs:2},'secret','records'),null);
});
