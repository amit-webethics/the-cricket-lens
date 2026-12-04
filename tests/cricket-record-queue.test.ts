import test from 'node:test';
import assert from 'node:assert/strict';
import {initialQueue,retryDelayHours} from '../lib/cricket-records/queue-plan';
test('queue prioritizes all 45 all-time and 45 current-year datasets',()=>{
 const jobs=initialQueue(2026);
 assert.equal(jobs.filter(j=>j.priority===0).length,45);
 assert.equal(jobs.filter(j=>j.priority===10).length,45);
 assert.equal(new Set(jobs.map(j=>[j.statsType,j.matchType,j.year,j.team,j.opponent].join(':'))).size,jobs.length);
 assert.ok(jobs.every(j=>!j.team||!j.opponent||j.team!==j.opponent));
 assert.ok(!jobs.some(j=>j.matchType===3&&j.year>0&&j.year<2005));
});
test('failed imports back off and are capped at 30 days',()=>{
 assert.equal(retryDelayHours(1),24);
 assert.equal(retryDelayHours(2),48);
 assert.equal(retryDelayHours(20),720);
});
