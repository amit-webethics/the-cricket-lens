import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {createMomentStore} from '../lib/legends/moment-store';
import {momentSchema} from '../lib/legends/moment-schema';
import type {database} from '../lib/cms/db';
const draft=momentSchema.parse({slug:'test-moment',title:'Test moment',year:2001,venue:'Kolkata',kind:'Historic match',teams:['India','Australia'],subject:'India and Australia',summary:'A historic Test.',introduction:'A historical match.',blocks:[{type:'story',heading:'The story',body:['A reviewed story.'],images:[]}],sources:[{label:'Reference',url:'https://example.com'}]});
test('moments publication validates review and database visibility',async()=>{
 const db=new PGlite();
 try{
  const migration=await readFile(new URL('../db/016_iconic_moments.sql',import.meta.url),'utf8');await db.exec(migration);await db.exec(migration);
  const query=(strings:TemplateStringsArray,...values:unknown[])=>{let statement=strings[0];for(let i=0;i<values.length;i++)statement+='$'+(i+1)+strings[i+1];return db.query(statement,values).then(result=>result.rows);};
  const store=createMomentStore(Object.assign(query,{json:JSON.stringify}) as unknown as ReturnType<typeof database>);
  const saved=await store.save(draft);assert.equal(saved.item.status,'draft');assert.equal(await store.published(draft.slug),null);assert.equal((await store.summaries()).length,0);
  await assert.rejects(store.save({...draft,status:'published'},saved.item.id,saved.item.revision));
  const live=await store.save({...draft,status:'published',verified:true},saved.item.id,saved.item.revision);
  assert.equal((await store.published(draft.slug))?.title,draft.title);assert.equal((await store.summaries()).length,1);assert.equal(Object.hasOwn((await store.summaries())[0],'blocks'),false);
  await assert.rejects(store.remove(live.item.id,live.item.revision),/EDIT_CONFLICT/);
  await assert.rejects(store.save(draft,saved.item.id,saved.item.revision),/EDIT_CONFLICT/);
  const archived=await store.save({...draft,status:'archived'},live.item.id,live.item.revision);assert.equal(archived.previousPublic,draft.slug);assert.equal(await store.published(draft.slug),null);
  await store.remove(archived.item.id,archived.item.revision);assert.equal((await store.list()).length,0);
 }finally{await db.close();}
});
