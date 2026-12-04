import test from 'node:test';
import assert from 'node:assert/strict';
import {datasetInput,initialDatasets,recordsUrl,parseRecordsResponse,providerResponseSummary} from '../lib/cricket-records/contract';

test('45 independent base datasets per year',()=>{
 const datasets=initialDatasets();
 assert.equal(datasets.length,45);
 assert.equal(new Set(datasets.map(x=>JSON.stringify(x))).size,45);
});
test('all-time request omits optional filters; filtered requests use provider IDs',()=>{
 const base=datasetInput.parse({statsType:'mostRuns',matchType:1});
 assert.equal(recordsUrl(base).href,'https://cricbuzz-cricket2.p.rapidapi.com/stats/v1/topstats/0?statsType=mostRuns&matchType=1');
 assert.equal(recordsUrl({...base,year:2024,team:2,opponent:4}).searchParams.get('opponent'),'4');
});
test('invalid same-team filter is rejected',()=>{
 assert.throws(()=>datasetInput.parse({statsType:'mostRuns',matchType:1,team:2,opponent:2}));
});
test('filter-only responses cannot overwrite a valid dataset',()=>{
 assert.throws(()=>parseRecordsResponse({headers:['Batter','M','I','R','SR'],filter:{selectedTeam:'IND',selectedOpposition:'IND'}}));
 assert.throws(()=>parseRecordsResponse({headers:['Batter'],values:[]}));
 assert.throws(()=>parseRecordsResponse({headers:['Batter','R'],values:[{values:['Example'] }]}));
});
test('synthetic populated row fixture is normalized',()=>{
 assert.deepEqual(parseRecordsResponse({headers:['Batter','R'],values:[{values:['Example','100']}]}).rows,[['Example','100']]);
});

test('documented leading player ID is not a display column',()=>{
 const result=parseRecordsResponse({headers:['Batter','M','I','R','SR'],values:[{values:['123','Example','8','12','450','54.5']}]});
 assert.deepEqual(result.rows,[['Example','8','12','450','54.5']]);
 assert.deepEqual(result.playerIds,['123']);
});

test('provider response fixture from all-time Test records handles empty statistic cells',()=>{
 const result=parseRecordsResponse({
  filter:{matchtype:[{matchTypeId:'1',matchTypeDesc:'test'}],team:[{id:'2',teamShortName:'IND'}],selectedMatchType:'test'},
  headers:['Batter','M','I','R','SR'],
  values:[{values:['25','Tendulkar','200','329','15921','54.08']},{values:['4160','G Sobers','93','160','8032','']}],
  appIndex:{seoTitle:'Cricbuzz',webURL:'www.cricbuzz.com'}
 });
 assert.deepEqual(result.rows,[['Tendulkar','200','329','15921','54.08'],['G Sobers','93','160','8032','']]);
 assert.deepEqual(result.playerIds,['25','4160']);
});
test('filter-only provider response includes safe shape diagnostics',()=>{
 assert.throws(()=>parseRecordsResponse({headers:['Batter','M','I','R','SR'],filter:{selectedMatchType:'test'}}),/headers=array\(5\); values=missing; filter=object/);
});

test('serialized or explicitly wrapped provider records are normalized',()=>{
 const fixture={headers:['Batter','R'],values:[{values:['25','Example','100']}]};
 for(const input of [JSON.stringify(fixture),{data:fixture},{body:JSON.stringify(fixture)}]){
  assert.deepEqual(parseRecordsResponse(input).rows,[['Example','100']]);
 }
 assert.throws(()=>parseRecordsResponse({error:'failed',data:fixture}));
 assert.throws(()=>parseRecordsResponse({data:fixture,result:fixture}));
});
test('diagnostics distinguish provider errors without echoing the credential',()=>{
 const summary=providerResponseSummary({message:'Invalid subscription for secret-example-key',status:403},'secret-example-key');
 assert.match(summary,/keys=message, status/);
 assert.match(summary,/Invalid subscription for \[redacted\]/);
 assert.ok(!summary.includes('secret-example-key'));
});
