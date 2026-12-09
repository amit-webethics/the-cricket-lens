import {test,before,after} from 'node:test';
import {MAX_IMAGE_UPLOAD_BYTES} from '../lib/cms/media-upload';
import {parseArticleTable} from '../lib/cms/article-table';
import {fillEditorFromSource} from '../lib/cms/editor-source';
import {classifyStory,suggestDraftMetadata} from '../lib/cms/story-suggestions';
import {draftMarkdownTemplate,parseDraftMarkdown} from '../lib/cms/draft-markdown';
import {indexArticleGroups} from '../lib/cms/article-groups';
import {importedArticleContent} from '../lib/cms/draft-markdown';
import {selectRelatedStories} from '../lib/cms/related-stories';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHmac,scryptSync} from 'node:crypto';
import {PGlite} from '@electric-sql/pglite';
import {NextRequest} from 'next/server';
import {createContentStore} from '../lib/cms/db';
import {handleInstagram} from '../lib/cms/instagram';
import {login,validSession,hash,verifyPassword} from '../lib/cms/auth';
import {GET,POST} from '../app/api/admin/[...path]/route';
let engine:PGlite;let sql:any;let store:ReturnType<typeof createContentStore>;let category:any;let author:any;let article:any;let token:string;
// This small tagged-query adapter runs the unchanged repository SQL on PostgreSQL's
// WASM engine in process. It does not mock query results or require network sockets.
function adapter(db:any){const query:any=async(strings:TemplateStringsArray,...values:any[])=>{let text=strings[0];for(let i=0;i<values.length;i++)text+=`$${i+1}`+strings[i+1];return (await db.query(text,values)).rows;};query.json=(v:any)=>JSON.stringify(v);query.begin=(fn:any)=>db.transaction((tx:any)=>fn(adapter(tx)));return query;}
const salt='test-only-salt';const origin='http://localhost:4173';

test('Instagram retries check the same container before publishing again', async t => {
 const accessToken='test-only-instagram-token';
 const previous=process.env.INSTAGRAM_ACCESS_TOKEN;
 process.env.INSTAGRAM_ACCESS_TOKEN=accessToken;
 t.after(()=>{if(previous===undefined)delete process.env.INSTAGRAM_ACCESS_TOKEN;else process.env.INSTAGRAM_ACCESS_TOKEN=previous;});

 const accountId='17841412345678901';
 const containerId='17841412345678902';
 const proof=createHmac('sha256',accessToken).update(`instagram-publish:${accountId}:${containerId}`).digest('hex');
 const publish=()=>handleInstagram(new Request(`${origin}/api/admin/instagram/publish`,{
  method:'POST',body:JSON.stringify({accountId,containerId,proof}),
 }),['publish']);

 let posted=false;
 const fetchGraph=t.mock.method(globalThis,'fetch',async (input:URL,init:RequestInit)=>{
  assert.equal(input.hostname,'graph.instagram.com');
  if(init.method==='POST'){
   assert.equal(input.pathname,`/v27.0/${accountId}/media_publish`);
   assert.equal(String(init.body),`creation_id=${containerId}`);
   posted=true;
   throw new Error('Connection closed after Meta accepted the publish');
  }
  assert.equal(input.pathname,`/v27.0/${containerId}`);
  return Response.json({status_code:posted?'PUBLISHED':'FINISHED'});
 });

 assert.equal((await publish()).status,502);
 assert.deepEqual(await publish(),{status:200,data:{status:'PUBLISHED'}});
 assert.equal(fetchGraph.mock.callCount(),3);
});
const route=(method:string,path:string,body?:unknown,requestOrigin=origin)=>{const req=new NextRequest(`${origin}/api/admin/${path}`,{method,headers:{...(body?{'content-type':'application/json'}:{}),origin:requestOrigin},...(body?{body:JSON.stringify(body)}:{})});return ({GET,POST} as any)[method](req,{params:Promise.resolve({path:path.split('/')})});};
before(async()=>{engine=await PGlite.create();await engine.exec(await readFile(join(process.cwd(),'db/001_cms.sql'),'utf8'));sql=adapter(engine);store=createContentStore(sql);process.env.DATABASE_URL='postgresql://test-only-unconnected';process.env.ADMIN_EMAIL='editor@example.com';process.env.ADMIN_PASSWORD_HASH=`scrypt:${salt}:${scryptSync('correct-test-password',salt,64).toString('hex')}`;});
after(async()=>{await engine?.close();});
test('media limit migration accepts 4 MB and rejects larger images', async () => {
 const insert = (size: number, filename: string) => engine.query(
  "INSERT INTO cms_media(filename,mime_type,bytes,alt) VALUES ($1,'image/png',$2,'Test image')",
  [filename,new Uint8Array(size)],
 );
 await insert(1024,'existing.png');
 const migration = await readFile(join(process.cwd(),'db/007_media_upload_limit.sql'),'utf8');
 await engine.exec(migration);
 await engine.exec(migration);
 await insert(MAX_IMAGE_UPLOAD_BYTES,'maximum.png');
 await assert.rejects(insert(MAX_IMAGE_UPLOAD_BYTES+1,'too-large.png'),{code:'23514'});
 const {rows} = await engine.query('SELECT filename FROM cms_media ORDER BY filename');
 assert.deepEqual(rows,[{filename:'existing.png'},{filename:'maximum.png'}]);
});

test('PostgreSQL admin publishing lifecycle',async t=>{
 await t.test('API rejects anonymous and cross-site mutations',async()=>{assert.equal((await route('GET','articles')).status,401);assert.equal((await route('POST','login',{email:'editor@example.com',password:'correct-test-password'},'https://bad.example')).status,403);});
 await t.test('password checks and hashed sessions work',async()=>{assert.equal(await login('editor@example.com','wrong-password',()=>sql),null);assert.equal(verifyPassword('anything','broken'),false);token=(await login('editor@example.com','correct-test-password',()=>sql))!;assert.ok(token);assert.equal(await validSession(token,()=>sql),true);const rows=await engine.query<any>('SELECT token_hash FROM cms_sessions');assert.equal(rows.rows[0].token_hash,hash(token));assert.notEqual(rows.rows[0].token_hash,token);});
 await t.test('categories and authors persist',async()=>{category=await store.saveEntry('categories',{title:'Match Reports',slug:'match-reports',status:'published',description:''});author=await store.saveEntry('authors',{title:'Editor',slug:'editor',status:'published',bio:'A cricket writer',role:'Editor',imageUrl:''});assert.equal((await store.listEntries('categories')).length,1);});
 await t.test('drafts save but never appear in public queries',async()=>{article=await store.saveEntry('articles',{title:'Test story',slug:'test-story',status:'draft',description:'An independently written test story.',categoryId:category.id,authorId:author.id,minutes:3,sections:[{heading:'The turning point',body:['Some original analysis.']}],sources:[]});assert.equal((await store.listEntries('articles',true)).length,0);});
 await t.test('publication requires verification and a source',async()=>{await assert.rejects(store.saveEntry('articles',{...article.data,status:'published'},article.id,article.revision));});
 await t.test('publishing retains data and makes it public',async()=>{article=await store.saveEntry('articles',{...article.data,status:'published',verified:true,sources:[{label:'Official source',url:'https://www.icc-cricket.com/'}]},article.id,article.revision);assert.equal(article.revision,2);assert.ok(article.publishedAt);assert.equal((await store.listEntries('articles',true))[0].title,'Test story');});
 await t.test('duplicate slugs and stale revisions are rejected',async()=>{await assert.rejects(store.saveEntry('articles',article.data),{code:'23505'});await assert.rejects(store.saveEntry('articles',{...article.data,title:'Stale title'},article.id,1),/EDIT_CONFLICT/);assert.equal((await store.listEntries('articles'))[0].title,'Test story');});
 await t.test('batch imports force draft status and skip existing slugs on retry',async()=>{
  const publishedSlug=article.slug;
  const newSlug='imported-test-story';
  const result=await store.importArticleDrafts([
   {...article.data,slug:publishedSlug,title:'Do not overwrite'},
   {...article.data,slug:newSlug,scheduledAt:'2028-01-01T00:00:00Z',series:'Test series'},
  ],category.id,author.id);
  assert.deepEqual(result.imported.map(row=>row.slug),[newSlug]);
  assert.deepEqual(result.skipped.map(row=>row.slug),[publishedSlug]);
  const imported=(await store.listEntries('articles')).find(row=>row.slug===newSlug);
  assert.equal(imported?.status,'draft');
  assert.equal(imported?.data.status,'draft');
  assert.equal(imported?.data.scheduledAt,'');
  assert.equal(imported?.data.series,'Test series');
  assert.equal(imported?.data.verified,false);
  assert.equal(imported?.publishedAt,null);
  assert.deepEqual((await store.listEntries('articles',true)).map(row=>row.title),['Test story']);
  assert.deepEqual((await store.importArticleDrafts([imported!.data],category.id,author.id)).imported,[]);
  assert.deepEqual((await store.existingArticleSlugs([newSlug,'missing-slug'])),[newSlug]);
 });
 await t.test('active article references cannot be archived',async()=>{await assert.rejects(store.saveEntry('categories',{...category.data,status:'archived'},category.id,category.revision),/used by articles/);});
 await t.test('markdown updates are atomic and retain the existing article settings',async()=>{
  const [matched]=await store.articleImportMatches([article.slug]);
  const [draft]=parseDraftMarkdown(draftMarkdownTemplate).articles;
  const content=importedArticleContent({...draft,minutes:5});
  await assert.rejects(store.updateImportedArticles([
   {slug:article.slug,revision:matched.revision,content},
   {slug:'missing-article',revision:1,content},
  ]),/EDIT_CONFLICT/);
  const [unchanged]=await store.articleImportMatches([article.slug]);
  assert.equal(unchanged.revision,matched.revision);
  await store.updateImportedArticles([{slug:article.slug,revision:matched.revision,content}]);
  const updated=(await store.listEntries('articles',true)).find(row=>row.slug===article.slug);
  assert.equal(updated?.title,draft.title);
  assert.equal(updated?.data.minutes,5);
  assert.equal(updated?.data.authorId,article.data.authorId);
  assert.equal(updated?.data.imageUrl,article.data.imageUrl);
  assert.equal(updated?.publishedAt,article.publishedAt);
  await store.saveEntry('articles',article.data,article.id,updated?.revision);
  article=(await store.listEntries('articles',true)).find(row=>row.id===article.id)!;
 });
 await t.test('child articles require a main and keep the relationship when the main is archived',async()=>{
  const base={...article.data,status:'draft',verified:false};
  const main=await store.saveEntry('articles',{...base,slug:'group-main',articleRole:'main'});
  const childData={...base,slug:'group-child',articleRole:'child',parentArticleId:main.id,childOrder:2};
  const child=await store.saveEntry('articles',childData);
  assert.equal(child.data.parentArticleId,main.id);
  assert.equal(child.data.childOrder,2);
  const otherChild=await store.saveEntry('articles',{...childData,slug:'group-other-child'});
  await assert.rejects(store.saveEntry('articles',{...childData,parentArticleId:otherChild.id},child.id,child.revision),/standalone or main/);
  await assert.rejects(store.saveEntry('articles',{...childData,parentArticleId:'11111111-1111-4111-8111-111111111111'},child.id,child.revision),/standalone or main/);
  await assert.rejects(store.saveEntry('articles',{...childData,parentArticleId:child.id},child.id,child.revision),/different article/);
  await assert.rejects(store.saveEntry('articles',{...main.data,articleRole:'standalone'},main.id,main.revision),/still has child articles/);
  const archived=await store.saveEntry('articles',{...main.data,status:'archived'},main.id,main.revision);
  assert.equal(archived.status,'archived');
  const reloaded=(await store.listEntries('articles')).find(record=>record.id===child.id);
  assert.equal(reloaded?.data.parentArticleId,main.id);
 });
 await t.test('creating and editing child articles promotes standalone and legacy parents atomically',async()=>{
  const base={...article.data,status:'draft',verified:false};
  const standalone=await store.saveEntry('articles',{...base,slug:'standalone-parent'});
  const legacy=await store.saveEntry('articles',{...base,slug:'legacy-parent'});
  await sql`UPDATE cms_records SET data=data - 'articleRole' WHERE id=${legacy.id}`;
  const childData={...base,slug:'new-group-child',articleRole:'child',parentArticleId:legacy.id};
  const child=await store.saveEntry('articles',childData);
  const find=async(id:string)=>(await store.listEntries('articles')).find(row=>row.id===id)!;
  const promotedLegacy=await find(legacy.id);
  assert.equal(promotedLegacy.data.articleRole,'main');
  assert.equal(promotedLegacy.revision,legacy.revision+1);
  assert.equal(promotedLegacy.status,legacy.status);
  assert.equal(promotedLegacy.data.description,legacy.data.description);
  const edit={...childData,parentArticleId:standalone.id};
  await assert.rejects(store.saveEntry('articles',edit,child.id,child.revision+1),/EDIT_CONFLICT/);
  assert.equal((await find(standalone.id)).data.articleRole,'standalone');
  const updated=await store.saveEntry('articles',edit,child.id,child.revision);
  assert.equal(updated.data.parentArticleId,standalone.id);
  assert.equal((await find(standalone.id)).data.articleRole,'main');
  assert.equal((await find(standalone.id)).revision,standalone.revision+1);
 });
 await t.test('unsafe content URLs and missing authors are rejected',async()=>{await assert.rejects(store.saveEntry('articles',{...article.data,slug:'bad-image',imageUrl:'javascript:alert(1)'}));await assert.rejects(store.saveEntry('articles',{...article.data,slug:'bad-author',authorId:'11111111-1111-4111-8111-111111111111'}),/active category and author/);});
 await t.test('news uses verified publishing workflow',async()=>{const draft=await store.saveEntry('news',{title:'Squad announcement',slug:'squad-announcement',status:'draft',summary:'An official squad update.',sourceLabel:'BCCI',sourceUrl:'https://www.bcci.tv/',team:'India',verified:false});assert.equal((await store.listEntries('news',true)).length,0);await assert.rejects(store.saveEntry('news',{...draft.data,status:'published'},draft.id,draft.revision));await store.saveEntry('news',{...draft.data,status:'published',verified:true},draft.id,draft.revision);assert.equal((await store.listEntries('news',true)).length,1);});
 await t.test('unpublishing removes articles from public results',async()=>{await store.saveEntry('articles',{...article.data,status:'draft'},article.id,article.revision);assert.equal((await store.listEntries('articles',true)).length,0);});
 await t.test('expired sessions are denied and login attempts are throttled',async()=>{await engine.exec("UPDATE cms_sessions SET expires_at=now()-interval '1 second'");assert.equal(await validSession(token,()=>sql),false);for(let i=0;i<10;i++)await login('editor@example.com','wrong',()=>sql);await assert.rejects(login('editor@example.com','wrong',()=>sql),/RATE_LIMIT/);});
});

test('missing admin configuration fails closed even with a session token',async()=>{const saved=process.env.ADMIN_PASSWORD_HASH;try{delete process.env.ADMIN_PASSWORD_HASH;assert.equal(await validSession('a'.repeat(64),()=>{throw new Error('Database should not be queried')}),false);}finally{process.env.ADMIN_PASSWORD_HASH=saved;}});

test('published article groups order child links and keep stories accessible without a published main',()=>{
 const main={id:'main',articleRole:'main' as const};
 const first={id:'first',articleRole:'child' as const,parentArticleId:'main',childOrder:1};
 const second={id:'second',articleRole:'child' as const,parentArticleId:'main',childOrder:2};
 const last={id:'last',articleRole:'child' as const,parentArticleId:'main'};
 const standalone={id:'standalone'};
 const groups=indexArticleGroups([last,second,main,standalone,first]);
 assert.deepEqual(groups.topLevel,[main,standalone]);
 assert.deepEqual(groups.childrenFor(main),[first,second,last]);
 assert.equal(groups.mainFor(first),main);
 assert.deepEqual(indexArticleGroups([standalone,first]).topLevel,[standalone,first]);
});

test('related stories favor group and topic matches and link to distinct stories',()=>{
 const current={slug:'current',series:'A tour',team:'Australia',category:'Analysis',tags:['Test cricket']};
 const sibling={slug:'sibling'};
 const series={slug:'series',series:' a TOUR '};
 const topic={slug:'topic',tags:['TEST CRICKET','test cricket']};
 const team={slug:'team',team:'australia'};
 const category={slug:'category',category:'analysis'};
 const recent={slug:'recent'};
 const filler={slug:'other-recent'};
 assert.deepEqual(
  selectRelatedStories(current,[current,recent,team,category,topic,series,sibling,filler],[current,sibling]).map(story=>story.slug),
  ['sibling','series','topic','team','category','recent'],
 );
 assert.deepEqual(selectRelatedStories({slug:'one'},[{slug:'one'},{slug:'two'}]),[{slug:'two'}]);
});

test('article Markdown imports preserve a series, table slugs, paragraphs and source URLs',()=>{
 const document=draftMarkdownTemplate.replace(
  '# Example Cricket Series',
  '# Example Cricket Series\n\n| Article | Sidebar label | URL slug |\n| --- | --- | --- |\n| 2 | Second story | another-article-slug |',
 );
 const {series,articles}=parseDraftMarkdown(document.replaceAll('\n','\r\n'));
 assert.equal(series,'Example Cricket Series');
 assert.equal(articles.length,2);
 assert.equal(articles[0].slug,'an-original-article-headline');
 assert.equal(articles[1].slug,'another-article-slug');
 assert.equal(articles[0].sections[0].body.length,2);
 assert.deepEqual(articles[0].sources,[{label:'Source name',url:'https://example.com/source'}]);
 assert.throws(()=>parseDraftMarkdown(document.replace('https://','http://')), /HTTPS link/);
});

test('admin authorization requires a verified, allowlisted email',async()=>{const {authorizeUser}=await import('../lib/neon/authorization');const db=await PGlite.create();try{await db.exec("CREATE TABLE cms_admin_authorized (email text primary key, active boolean not null); INSERT INTO cms_admin_authorized VALUES ('admin@example.com',true),('disabled@example.com',false)");const connection=()=>adapter(db) as any;assert.equal(await authorizeUser({email:'ADMIN@example.com',emailVerified:true},connection),true);assert.equal(await authorizeUser({email:'admin@example.com',emailVerified:false},connection),false);assert.equal(await authorizeUser({email:'other@example.com',emailVerified:true},connection),false);assert.equal(await authorizeUser({email:'disabled@example.com',emailVerified:true},connection),false);assert.equal(await authorizeUser(null,connection),false);}finally{await db.close()}});

test('imported story suggestions preserve uncertainty and fit draft field limits',()=>{
 const preview=classifyStory({title:'India name their squad',sourceCategory:'Match Previews'});
 assert.equal(preview.kind,'articles');
 assert.equal(preview.category,'Match Previews');
 assert.equal(classifyStory({title:'Devon Conway ruled out of ODI opener'}).kind,'news');
 assert.equal(classifyStory({title:'A day at the ground',suggestedType:'News'}).kind,'review');
 assert.equal(classifyStory({title:'A day at the ground',url:'https://example.com/features/story'}).kind,'articles');
 assert.deepEqual(suggestDraftMetadata({title:'IPL and T20I update',tags:'India, india | Bowling'}).tags,['India','Bowling']);
 const metadata=suggestDraftMetadata({title:'IPL and T20I update '.repeat(12),summary:'The upcoming fixtures have been confirmed. '.repeat(12)});
 assert.deepEqual(metadata.tags,['IPL','T20I']);
 assert.ok(metadata.seoTitle.length<=70);
 assert.ok(metadata.seoDescription.length<=180);
 assert.equal(suggestDraftMetadata({title:'A day at the ground'}).seoDescription,'A day at the ground');
});

test('source fetch preserves editable sections and suggests an image',()=>{
 const source={
  url:'https://example.com/story',publisher:'Cricket source',title:'Team update',
  fetchedAt:'2026-11-20T00:00:00.000Z',text:'Raw reference for fact checking.',
  sections:[] as {heading:string;body:string[]}[],warning:'',tags:['ODI'],imageUrl:'https://example.com/story.jpg',
 };
 const sections=[
  {heading:'Conway ruled out of the opener',body:['Conway will miss the first ODI.']},
  {heading:'New Zealand consider a replacement',body:['The captain discussed a replacement.','The final XI is pending.']},
 ];
 source.sections=sections;
 const article=fillEditorFromSource('articles',{verified:true,tags:['Existing tag']},source);
 assert.deepEqual(article.sections,sections);
 assert.deepEqual(article.sourceContent,[source]);
 assert.deepEqual(article.tags,['Existing tag']);
 assert.equal(article.sourceImageUrl,source.imageUrl);
 assert.equal(article.imageUrl,undefined);
 assert.equal(article.verified,false);
 const news=fillEditorFromSource('news',{summary:'Existing sidebar summary'},source);
 assert.equal(news.summary,'Existing sidebar summary');
 assert.equal(news.newsSections[1].content,sections[1].body.join('\n\n'));
 assert.ok(news.details.includes(sections[0].heading));
 assert.ok(!news.details.includes(source.text));
 const fallback=fillEditorFromSource('articles',{}, {...source,sections:[]});
 assert.deepEqual(fallback.sections,[{heading:'Source text',body:[source.text]}]);
});


test('imported Markdown tables retain their rows and renderable alignment', () => {
 const source = '# Cricket\n\n## 1. Test report card\n\n**Short introduction**\nIntro.\n\n### Record\n\nBefore the table.\n\n| Team | W–L–D | Points |\n| :--- | :---: | ---: |\n| India | 9–10–5 | 76 |\n| A \\| B | 1–0–0 | 12 |\n\nAfter the table.';
 const section = parseDraftMarkdown(source).articles[0].sections[0];
 assert.equal(section.body.length, 3);
 assert.equal(section.body[0], 'Before the table.');
 assert.deepEqual(parseArticleTable(section.body[1]), {
   headers:['Team','W–L–D','Points'],alignments:['left','center','right'],
   rows:[['India','9–10–5','76'],['A | B','1–0–0','12']],
 });
 assert.equal(section.body[2], 'After the table.');
 assert.equal(parseArticleTable(section.body[0]), null);
 assert.equal(parseArticleTable('A | B\nnot a delimiter | still text'), null);
 assert.equal(parseArticleTable('| A | B |\n| --- | --- |\n| missing |'), null);
 assert.deepEqual(parseArticleTable('Team | Points\n--- | ---:\nIndia | 76')?.rows, [['India','76']]);
});

test('social crawlers can access public media and get story image metadata', async () => {
 const {default: robots} = await import('../app/robots');
 const {SITE_URL, storyMetadata, storyJsonLd} = await import('../lib/seo');
 const previous = process.env.NEXT_PUBLIC_ALLOW_INDEXING;
 try {
  process.env.NEXT_PUBLIC_ALLOW_INDEXING = 'true';
  assert.deepEqual(robots().rules, [{userAgent:'*', allow:['/','/api/media/'], disallow:['/admin/','/api/']}]);
  process.env.NEXT_PUBLIC_ALLOW_INDEXING = 'false';
  assert.deepEqual(robots().rules, [{userAgent:'*', disallow:'/'}]);
 } finally {
  if (previous === undefined) delete process.env.NEXT_PUBLIC_ALLOW_INDEXING;
  else process.env.NEXT_PUBLIC_ALLOW_INDEXING = previous;
 }

 const imageUrl = '/api/media/11111111-1111-4111-8111-111111111111';
 const image = {url:SITE_URL+imageUrl+'/social/', alt:'Cricket at dusk'};
 for (const [kind, path] of [['article','/articles/story/'],['news','/news/story/']] as const) {
  const item = {title:'Story',imageUrl,imageAlt:image.alt};
  const metadata = storyMetadata(item,path,kind);
  assert.deepEqual(metadata.openGraph?.images,[{...image,secureUrl:image.url.startsWith('https://')?image.url:undefined,width:1200,height:630,type:'image/jpeg'}]);
  assert.deepEqual(metadata.twitter,{card:'summary_large_image', title:'Story', description:'Cricket news and analysis from The Cricket Lens', images:[image]});
  assert.deepEqual(storyJsonLd(item,path,kind).image,[SITE_URL+imageUrl+'/']);
  const socialImage = 'https://example.com/other.jpg';
  assert.deepEqual(storyMetadata({...item,socialImage},path,kind).twitter?.images,[{...image,url:socialImage}]);
  assert.deepEqual(storyMetadata({title:'Unillustrated story'},path,kind).twitter,{card:'summary', title:'Unillustrated story', description:'Cricket news and analysis from The Cricket Lens', images:[]});
 }
});

test('uploaded covers produce a 1200 by 630 JPEG for social previews', async () => {
 const {default: sharp} = await import('sharp');
 const {renderSocialImage} = await import('../lib/cms/social-image');
 const portrait = await sharp({create:{width:300,height:600,channels:4,background:'#f4eaca'}}).png().toBuffer();
 const image = await renderSocialImage(portrait);
 const {format,width,height} = await sharp(image).metadata();
 assert.deepEqual({format,width,height},{format:'jpeg',width:1200,height:630});
 assert.ok(image.length<500_000);
});


test('news Markdown maps summary, sections and required primary source', async () => {
 const {newsDraftMarkdownTemplate, importedNewsContent}=await import('../lib/cms/news-draft-markdown');
 const {articles}=parseDraftMarkdown(newsDraftMarkdownTemplate);
 const item=articles[0];
 const content=importedNewsContent({...item,minutes:3});
 assert.equal(content.summary,item.description);
 assert.equal(content.sourceUrl,item.sources[0].url);
 assert.equal(content.newsSections[0].content,item.sections[0].body.join('\n\n'));
 assert.throws(()=>importedNewsContent({...item,minutes:3,sources:[]}),/HTTPS source/);
 assert.throws(()=>importedNewsContent({...item,minutes:3,description:'word '.repeat(251)}),/250 words/);
});


test('draft export suffixes are removed from series labels without losing the series name',async()=>{
 const {cleanSeriesLabel}=await import('../lib/cms/series-label');
 assert.equal(cleanSeriesLabel('The Cricket Lens – Article drafts'),'The Cricket Lens');
 assert.equal(cleanSeriesLabel('IPL 2027 – News drafts'),'IPL 2027');
 assert.equal(cleanSeriesLabel('IPL 2027'),'IPL 2027');
 assert.equal(cleanSeriesLabel('News drafts'),'');
 assert.equal(cleanSeriesLabel(undefined),'');
 assert.equal(parseDraftMarkdown(draftMarkdownTemplate.replace('# Example Cricket Series','# IPL 2027 — News drafts')).series,'IPL 2027');
});
