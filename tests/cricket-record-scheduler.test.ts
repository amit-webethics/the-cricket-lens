import test from 'node:test';
import assert from 'node:assert/strict';
import {configuredRecordBudget,automaticCooldown} from '../lib/cricket-records/scheduler-policy';
test('daily quota accepts 100 and respects existing lower configuration',()=>{
 assert.equal(configuredRecordBudget(undefined),100);
 assert.equal(configuredRecordBudget('100'),100);
 assert.equal(configuredRecordBudget('90'),90);
 assert.equal(configuredRecordBudget('101'),45);
 assert.equal(configuredRecordBudget('-1'),45);
 assert.equal(configuredRecordBudget('not a number'),45);
});
test('automatic retry cooldown recognizes direct and embedded provider status',()=>{
 const attempt='2026-12-09T10:00:00Z';
 const now=Date.parse('2026-12-09T10:30:00Z');
 assert.equal(automaticCooldown('Records API returned HTTP 429. Rate limited',attempt,now),'2026-12-09T11:00:00.000Z');
 assert.equal(automaticCooldown('Records API returned HTTP 200 (provider code 403). Access denied',attempt,now),'2026-12-09T16:00:00.000Z');
 assert.equal(automaticCooldown('Records API returned HTTP 429.',attempt,Date.parse('2026-12-09T11:00:00Z')),null);
 assert.equal(automaticCooldown('Provider returned no supported player rows',attempt,now),null);
});
