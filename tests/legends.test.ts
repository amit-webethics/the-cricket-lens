import test from 'node:test';
import assert from 'node:assert/strict';
import {legendSchema,legendPath} from '../lib/legends/schema';
import {salimDuraniDraft} from '../lib/legends/pilot';

test('pilot is a valid private draft with no unlicensed image assets',()=>{
  const value=legendSchema.parse(salimDuraniDraft);
  assert.equal(value.status,'draft');
  assert.equal(value.verified,false);
  assert.equal(value.cover,null);
  assert.equal(value.portrait,null);
  assert.equal(value.statistics.length,2);
  assert.equal(legendPath(value),'/legends/india/salim-durani/');
});
test('publishing requires factual review and cited research',()=>{
  assert.equal(legendSchema.safeParse({...salimDuraniDraft,status:'published'}).success,false);
  assert.equal(legendSchema.safeParse({...salimDuraniDraft,status:'published',verified:true,sources:[]}).success,false);
  assert.equal(legendSchema.safeParse({...salimDuraniDraft,status:'published',verified:true}).success,true);
});
test('every image must have appropriate publishing permission, source credit and alt text',()=>{
  const image={url:'/api/media/00000000-0000-0000-0000-000000000001',alt:'Historic cricket photograph',caption:'',credit:'',rights:'',rightsConfirmed:false};
  const data={...salimDuraniDraft,status:'published',verified:true,cover:image};
  assert.equal(legendSchema.safeParse(data).success,false);
  assert.equal(legendSchema.safeParse({...data,cover:{...image,credit:'Rights holder',rights:'Licence reference',rightsConfirmed:true}}).success,true);
  const block={...salimDuraniDraft.blocks[0],images:[image]};
  assert.equal(legendSchema.safeParse({...salimDuraniDraft,status:'published',verified:true,blocks:[block]}).success,false);
  assert.equal(legendSchema.safeParse({...salimDuraniDraft,cover:{...image,url:'javascript:alert(1)'}}).success,false);
});
test('duplicate formats and invented negative totals are rejected',()=>{
  assert.equal(legendSchema.safeParse({...salimDuraniDraft,statistics:[salimDuraniDraft.statistics[0],salimDuraniDraft.statistics[0]]}).success,false);
  assert.equal(legendSchema.safeParse({...salimDuraniDraft,statistics:[{...salimDuraniDraft.statistics[0],runs:-1}]}).success,false);
});
