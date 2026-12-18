import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {createLegendStore} from '../lib/legends/store';
import type {database} from '../lib/cms/db';
import {salimDuraniDraft} from '../lib/legends/pilot';

test('legends migration, publication, projections, optimistic updates and archival',async()=>{
  const db=new PGlite();
  try{
    const migration=await readFile(new URL('../db/015_cricket_legends.sql',import.meta.url),'utf8');
    await db.exec(migration);await db.exec(migration);
    // Use the real store SQL with an in-memory PostgreSQL-compatible driver; no Neon access.
    const query=(strings:TemplateStringsArray,...values:unknown[])=>{
      let statement=strings[0];for(let i=0;i<values.length;i++)statement+='$'+(i+1)+strings[i+1];
      return db.query(statement,values).then(result=>result.rows);
    };
    const sql=Object.assign(query,{json:JSON.stringify}) as unknown as ReturnType<typeof database>;
    const store=createLegendStore(sql);
    const draft=await store.saveLegend(salimDuraniDraft);
    assert.equal(draft.item.status,'draft');
    assert.equal(draft.previousPublic,null);
    assert.equal((await store.publicLegendSummaries()).length,0);
    assert.equal(await store.findPublicLegend('india','salim-durani'),null);
    const list=await store.listLegends();
    assert.equal(list.length,1);assert.equal(Object.hasOwn(list[0],'data'),false);
    assert.equal((await store.getLegend(draft.item.id))?.name,'Salim Durani');
    const published=await store.saveLegend({...salimDuraniDraft,status:'published',verified:true},draft.item.id,draft.item.revision);
    assert.equal(published.item.revision,2);
    assert.equal(published.previousPublic,null);
    const summaries=await store.publicLegendSummaries();
    assert.equal(summaries.length,1);
    assert.equal(Object.hasOwn(summaries[0],'blocks'),false);
    assert.equal(Object.hasOwn(summaries[0],'statistics'),false);
    assert.equal((await store.findPublicLegend('india','salim-durani'))?.name,'Salim Durani');
    await assert.rejects(store.saveLegend(salimDuraniDraft,draft.item.id,draft.item.revision),/EDIT_CONFLICT/);
    const archived=await store.saveLegend({...salimDuraniDraft,status:'archived',slug:'salim-durani-retired'},draft.item.id,published.item.revision);
    assert.deepEqual(archived.previousPublic,{collection:'india',slug:'salim-durani'});
    assert.equal((await store.publicLegendSummaries()).length,0);
    assert.equal(await store.findPublicLegend('india','salim-durani'),null);
  }finally{await db.close();}
});
