import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultRecordSelection,recordsParams,parseRecordParams,availableFilterValues} from '../lib/cricket-records/view-contract';
test('records filter URLs round trip all selections',()=>{
 const input={...defaultRecordSelection,matchType:2 as const,year:2026,team:2,opponent:4};
 assert.deepEqual(parseRecordParams(new URLSearchParams(recordsParams(input))).data,input);
 assert.equal(parseRecordParams(new URLSearchParams('team=2&opponent=2')).success,false);
});
test('filter options are derived from stored compatible selections and preserve direct-link values',()=>{
 const rows=[{year:0,team:0,opponent:0,rowCount:50},{year:2026,team:0,opponent:0,rowCount:50},{year:2026,team:2,opponent:0,rowCount:20}];
 assert.deepEqual(availableFilterValues(rows,defaultRecordSelection,'year'),[2026,0]);
 assert.deepEqual(availableFilterValues(rows,defaultRecordSelection,'team'),[0]);
 assert.deepEqual(availableFilterValues(rows,{...defaultRecordSelection,year:2026},'team'),[0,2]);
 assert.deepEqual(availableFilterValues(rows,{...defaultRecordSelection,year:2024},'year'),[2026,2024,0]);
});
