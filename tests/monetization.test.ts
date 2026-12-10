import test from 'node:test';
import assert from 'node:assert/strict';
import {monetizationEnabled,eligibleGettyEmbed} from '../lib/monetization';
test('monetization requires explicit opt-in',()=>{assert.equal(monetizationEnabled(''),false);assert.equal(monetizationEnabled('false'),false);assert.equal(monetizationEnabled('true'),true)});
test('only confirmed Getty embeds are exposed during non-commercial operation',()=>{assert.equal(eligibleGettyEmbed('embed',true,false),'embed');assert.equal(eligibleGettyEmbed('embed',false,false),'');assert.equal(eligibleGettyEmbed('embed',true,true),'');assert.equal(eligibleGettyEmbed(undefined,true,false),'')});
