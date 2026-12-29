import {revalidateTag} from 'next/cache';
import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {MAX_IMAGE_UPLOAD_BYTES, MAX_IMAGE_UPLOAD_MB, MAX_IMAGE_UPLOAD_REQUEST_BYTES} from '../../../../lib/cms/media-upload';
import {database,listEntries,saveEntry} from '../../../../lib/cms/db';
import {sameOrigin} from '../../../../lib/cms/auth';import {isAdmin} from '../../../../lib/neon/server';
import {kinds,Kind} from '../../../../lib/cms/schema';
import {createCollectedStore,importApifyRun,runIdSchema,startApifyImport,getApifyImportStatus} from '../../../../lib/cms/collected';
export const runtime='nodejs';
export const maxDuration=60;
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'no-store'}});
function apifyRunError(error:unknown){
 const message=error instanceof Error?error.message:'';
 if(error instanceof z.ZodError)return json({error:'Invalid Apify run ID.'},400);
 if(/^(Configure APIFY_|Apify request failed \(\d+\)$|Apify run does not belong)/.test(message))return json({error:message},502);
 console.error('Apify collector request failed',{name:error instanceof Error?error.name:'Unknown error'});
 return json({error:'Unable to start or check the Apify run. Please try again.'},503);
}
async function handle(req:NextRequest,{params}:{params:Promise<{path:string[]}>}){const {path}=await params;try{
 if(req.method!=='GET'&&!sameOrigin(req))return json({error:'Request origin is not allowed'},403);
 if(path[0]==='session'&&req.method==='GET')return json({configured:!!process.env.NEON_AUTH_BASE_URL,authenticated:await isAdmin()});
 if(!await isAdmin())return json({error:'Sign in with the authorised admin account'},401);
 if(path[0]==='quiz-bank'){
  const {listBank,saveBankQuestion,importBank}=await import('../../../../lib/quiz-catalog');
  if(path.length===1&&req.method==='GET')return json({items:await listBank()});
  if(path.length===1&&req.method==='POST')return json(await saveBankQuestion(await req.json()));
  if(path[1]==='import'&&path.length===2&&req.method==='POST'){const raw=await req.text();if(Buffer.byteLength(raw)>1_000_000)return json({error:'Question import is too large.'},413);return json(await importBank(JSON.parse(raw)));}
  return json({error:'Method not allowed'},405);
 }
 if(path[0]==='quiz-catalog'&&path.length===1){
  const {listCatalog,saveCatalog}=await import('../../../../lib/quiz-catalog');
  if(req.method==='GET')return json({items:await listCatalog()});
  if(req.method==='POST')return json(await saveCatalog(await req.json()));
  return json({error:'Method not allowed'},405);
 }
 if(path[0]==='quiz-daily'){
  const {listDailySchedules,previewDaily,saveDaily,clearDaily}=await import('../../../../lib/quiz-catalog');
  if(path.length===1&&req.method==='GET'){const day=req.nextUrl.searchParams.get('day');return json(day?await previewDaily(day):{items:await listDailySchedules()});}
  if(path.length===1&&req.method==='POST')return json(await saveDaily(await req.json()));
  if(path[1]==='clear'&&req.method==='POST')return json(await clearDaily(z.object({day:z.string()}).parse(await req.json()).day));
  return json({error:'Method not allowed'},405);
 }
 if(path[0]==='quiz-config'&&path.length===1){
  const {listQuizConfig,saveQuizConfig}=await import('../../../../lib/quiz-config');
  if(req.method==='GET')return json({items:await listQuizConfig()});
  if(req.method==='POST')return json(await saveQuizConfig(await req.json()));
  return json({error:'Method not allowed'},405);
 }
 if(path[0]==='quiz-completed'&&path.length===1&&req.method==='GET'){
  const {completedQuizzes}=await import('../../../../lib/quiz-admin-report');
  const page=z.coerce.number().int().min(1).max(10000).parse(req.nextUrl.searchParams.get('page')||'1');
  return json(await completedQuizzes(page));
 }
 if(path[0]==='quiz-results'&&path.length===2&&req.method==='GET'){
  const id=z.union([z.uuid(),z.string().regex(/^practice-[a-f0-9]{32}$/)]).parse(path[1]);
  const {completedQuizReview}=await import('../../../../lib/quiz-admin-report');
  const review=await completedQuizReview(id);
  return review?json(review):json({error:'Completed quiz result not found.'},404);
 }
 if(path[0]==='quiz-results'&&path.length===3&&path[2]==='delete'&&req.method==='POST'){
  const id=z.union([z.uuid(),z.string().regex(/^practice-[a-f0-9]{32}$/)]).parse(path[1]);
  z.object({confirm:z.literal(true)}).strict().parse(await req.json());
  const {deletePrivateQuizResult}=await import('../../../../lib/quiz-admin-report');
  return await deletePrivateQuizResult(id)?json({ok:true}):json({error:'Only completed private attempts can be deleted. The result may have changed or already been removed. Refresh the list.'},409);
 }
 if(path[0]==='quiz-results'&&path.length===1){
  const {adminQuizResults,moderateQuizResult}=await import('../../../../lib/quiz-attempts');
  if(req.method==='GET')return json(await adminQuizResults(z.coerce.number().int().min(1).max(10000).parse(req.nextUrl.searchParams.get('page')||'1')));
  if(req.method==='POST'){const body=z.object({id:z.uuid(),hidden:z.boolean()}).parse(await req.json());return json(await moderateQuizResult(body.id,body.hidden));}
  return json({error:'Method not allowed'},405);
 }
 if(path[0]==='homepage-news'&&path.length===1){
  const {homepageNewsAdmin,saveHomepageNews}=await import('../../../../lib/cms/homepage-news');
  if(req.method==='GET')return json(await homepageNewsAdmin());
  if(req.method==='POST')return json(await saveHomepageNews(await req.json()));
  return json({error:'Method not allowed'},405);
 }
 if(path[0]==='instagram'){
  const {handleInstagram}=await import('../../../../lib/cms/instagram');
  const result=await handleInstagram(req,path.slice(1));
  return json(result.data,result.status);
 }
 if(path.length===2&&(path[0]==='articles'||path[0]==='news')&&path[1]==='import'){
  if(req.method!=='POST')return json({error:'Method not allowed'},405);
  const {handleDraftImport}=await import('../../../../lib/cms/draft-import');
  const result=await handleDraftImport(req,path[0]);
  return json(result.data,result.status);
 }
 if(path[0]==='source-content'&&req.method==='POST'){
 const {fetchSourceContent,sourceErrorMessage}=await import('../../../../lib/cms/source-content');
 const body=z.object({url:z.string().max(1500)}).parse(await req.json());
 try{return json({source:await fetchSourceContent(body.url)});}catch(e:any){console.error('Source fetch failed',{code:e.message?.startsWith('SOURCE_')?e.message:e.name});return json({error:sourceErrorMessage(e.message)},e.message==='SOURCE_URL'?400:502);}
 }
 if(path[0]==='draft-section'&&req.method==='POST'){
 const {sectionDraftInput,generateSection,draftErrorMessage}=await import('../../../../lib/cms/drafting');
 const raw=await req.text();if(Buffer.byteLength(raw)>500000)return json({error:'Keep the drafting context below 500 KB.'},413);
 const input=sectionDraftInput.parse(JSON.parse(raw));
 const references=input.articleId?await database()`SELECT data FROM cms_collected WHERE entry_id=${input.articleId} OR COALESCE(group_id,id) IN (SELECT COALESCE(group_id,id) FROM cms_collected WHERE entry_id=${input.articleId})`:[];
 try{return json(await generateSection(input,references.map(r=>r.data)));}catch(e:any){
  console.error('Section drafting failed',{code:e.message?.startsWith('DRAFT_')?e.message:e.name});
  const message=draftErrorMessage(e);
  return json({error:message},e.message==='DRAFT_NEEDS_FACTS'?400:503);
 }
 }
 if(path[0]==='series'&&path.length===1&&req.method==='GET'){
  const rows=await database()`SELECT min(btrim(data->>'series')) AS name FROM cms_records
   WHERE kind IN ('articles','news') AND btrim(data->>'series')<>''
   GROUP BY lower(btrim(data->>'series')) ORDER BY name`;
  return json({items:rows.map(row=>row.name)});
 }
 if(path[0]==='collected'){
 const store=createCollectedStore(database());
 if(req.method==='GET'&&path[1]==='run'&&path[2]){
  try{return json(await getApifyImportStatus(path[2]));}catch(error){return apifyRunError(error);}
 }
 if(req.method==='POST'&&path[1]==='run'&&path.length===2){
  try{return json(await startApifyImport(),202);}catch(error){return apifyRunError(error);}
 }
 if(req.method==='GET')return json({items:await store.list(),configured:!!process.env.APIFY_API_TOKEN&&!!process.env.APIFY_ACTOR_ID});
 if(req.method==='POST'&&path[1]==='clear'&&path.length===2)return json(await store.clearNew());
 if(req.method==='POST'&&path[1]==='merge'){const body=z.object({id:z.string().regex(/^[a-f0-9]{64}$/),target:z.string().regex(/^[a-f0-9]{64}$/)}).parse(await req.json());return json(await store.merge(body.id,body.target));}
 if(req.method==='POST'&&path[1]==='import'){const body=z.object({runId:runIdSchema}).parse(await req.json());try{return json(await importApifyRun(body.runId));}catch(e:any){console.error('Apify import failed',{name:e?.name||'Error',code:e?.code||null,message:String(e?.message||'Unknown import failure').slice(0,500)});const message=String(e?.message||'');if(message.startsWith('Apify request failed')||message.startsWith('Configure APIFY_')||message.startsWith('Run must be successful')||message.startsWith('Run exceeds')||message.startsWith('Unexpected Apify dataset'))return json({error:message},502);return json({error:'Import failed. Check Vercel function logs for the Apify import failure details.'},503);}}
 if(req.method==='POST'&&path[1]&&/^[a-f0-9]{64}$/.test(path[1])){const body=z.discriminatedUnion('action',[z.object({action:z.literal('dismiss')}),z.object({action:z.literal('classify'),kind:z.enum(['articles','news','review'])}),z.object({action:z.literal('draft'),kind:z.enum(['articles','news']),categoryId:z.uuid().optional(),authorId:z.uuid().optional()})]).parse(await req.json());
 if(body.action==='dismiss')return json({items:await store.dismiss(path[1])});
 if(body.action==='classify')return json(await store.classify(path[1],body.kind));
 return json({item:await store.convert(path[1],body)});}
 return json({error:'Method not allowed'},405);
 }
 if(path[0]==='media'){
 const sql=database();if(req.method==='GET'){const items=await sql`SELECT id,filename,mime_type,alt,credit,created_at,octet_length(bytes) AS size FROM cms_media ORDER BY created_at DESC`;return json({items});}
 if(req.method==='POST'){const sizeError=`Choose an image up to ${MAX_IMAGE_UPLOAD_MB} MB`;if(Number(req.headers.get('content-length')||0)>MAX_IMAGE_UPLOAD_REQUEST_BYTES)return json({error:sizeError},413);const form=await req.formData();const file=form.get('file');const alt=String(form.get('alt')||'').trim();const credit=String(form.get('credit')||'').trim();if(!(file instanceof File)||!alt||alt.length>250||credit.length>250)return json({error:'Choose an image and provide alternative text (maximum 250 characters).'},400);if(!file.size||file.size>MAX_IMAGE_UPLOAD_BYTES)return json({error:sizeError},413);const bytes=Buffer.from(await file.arrayBuffer());const valid=(file.type==='image/png'&&bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))||(file.type==='image/jpeg'&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255)||(file.type==='image/webp'&&bytes.subarray(0,4).toString()==='RIFF'&&bytes.subarray(8,12).toString()==='WEBP')||(file.type==='image/gif'&&/^GIF8[79]a$/.test(bytes.subarray(0,6).toString()));if(!valid)return json({error:'Upload a valid PNG, JPEG, WebP or GIF image'},400);const rows=await sql`INSERT INTO cms_media(filename,mime_type,bytes,alt,credit) VALUES(${file.name.slice(0,200)},${file.type},${bytes},${alt},${credit}) RETURNING id`;return json({id:rows[0].id,url:`/api/media/${rows[0].id}`},201);}
 if(req.method==='PATCH'&&path[1]){z.uuid().parse(path[1]);const body=z.object({alt:z.string().trim().min(1).max(250),credit:z.string().max(250)}).parse(await req.json());const rows=await sql`UPDATE cms_media SET alt=${body.alt},credit=${body.credit} WHERE id=${path[1]} RETURNING id`;return rows.length?json({ok:true}):json({error:'Image not found'},404);}
 return json({error:'Method not allowed'},405);
 }
 const kind=path[0] as Kind;if(!kinds.includes(kind))return json({error:'Not found'},404);
 if(req.method==='GET')return json({items:await listEntries(kind)});
 if(req.method==='POST'&&path.length===1)return json({item:await saveEntry(kind,await req.json())},201);
 if(req.method==='PUT'&&path[1]){z.uuid().parse(path[1]);const {revision,...data}=await req.json();return json({item:await saveEntry(kind,data,path[1],z.number().int().positive().parse(revision))});}
 return json({error:'Method not allowed'},405);
 }catch(e:any){if(e instanceof z.ZodError)return json({error:e.issues.map((i:any)=>`${i.path.join('.')}: ${i.message}`).join('\n')},400);if(e.message==='RATE_LIMIT')return json({error:'Too many attempts. Please try again in 15 minutes.'},429);if(e.code==='23505')return json({error:'This URL slug is already in use. Choose another.'},409);if(e.message==='EDIT_CONFLICT')return json({error:'Someone updated this entry. Reload before saving your changes.'},409);if(e.message?.startsWith('Choose ')||e.message?.startsWith('This entry')||e.message?.startsWith('The settings'))return json({error:e.message},400);console.error('CMS request failed',{code:e.code||e.name});return json({error:'Unable to complete this request. Check database configuration and migrations.'},503);}}
export const GET=handle;
async function mutate(req:NextRequest,context:{params:Promise<{path:string[]}>}){
 const response=await handle(req,context);
 if(response.ok){
  const {path}=await context.params;
  if(kinds.includes(path[0] as Kind))revalidateTag('cms:'+path[0],{expire:0});
  if(path[0]==='homepage-news')revalidateTag('cms:homepage-news',{expire:0});
  if(path[0].startsWith('quiz-'))revalidateTag('quiz:catalog',{expire:0});
  if(path[0]==='quiz-results')revalidateTag('quiz:leaderboard',{expire:0});
 }
 return response;
}
export const POST=mutate;export const PUT=mutate;export const PATCH=mutate;
