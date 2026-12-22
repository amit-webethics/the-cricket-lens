import {NextRequest,NextResponse} from 'next/server';
import {revalidateTag} from 'next/cache';
import {z} from 'zod';
import {sameOrigin} from '../../../../lib/cms/auth';
import {isAdmin} from '../../../../lib/neon/server';
import {momentStore} from '../../../../lib/legends/moment-store';
import {momentCacheTag} from '../../../../lib/legends/moment-schema';
export const runtime='nodejs';
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'no-store'}});
const identitySchema=z.object({id:z.uuid(),revision:z.number().int().positive()});
async function handle(req:NextRequest){
 try{
   if(req.method!=='GET'&&!sameOrigin(req))return json({error:'Request origin is not allowed'},403);
   if(!await isAdmin())return json({error:'Sign in with the authorised admin account'},401);
   const store=momentStore();
   if(req.method==='GET'){const id=req.nextUrl.searchParams.get('id');if(!id)return json({items:await store.list()});const item=await store.get(z.uuid().parse(id));return item?json({item}):json({error:'Moment not found'},404);}
   const raw=await req.text();if(Buffer.byteLength(raw)>1_500_000)return json({error:'Keep content below 1.5 MB; upload photos through Media Library.'},413);
   const body=JSON.parse(raw);
   if(req.method==='DELETE'){const {id,revision}=identitySchema.parse(body);await store.remove(id,revision);return json({ok:true});}
   const identity=req.method==='PUT'?identitySchema.parse(body):undefined;
   const {item,previousPublic}=await store.save(body.data,identity?.id,identity?.revision);
   if(previousPublic||item.status==='published'){
     revalidateTag('cms:moments-index',{expire:0});
     for(const slug of new Set([...(previousPublic?[previousPublic]:[]),...(item.status==='published'?[item.slug]:[])]))revalidateTag(momentCacheTag(slug),{expire:0});
   }
   return json({item},req.method==='POST'?201:200);
 }catch(error:any){
   if(error instanceof z.ZodError)return json({error:error.issues.map(i=>i.path.join('.')+': '+i.message).join('\n')},400);
   if(error instanceof SyntaxError)return json({error:'Invalid JSON'},400);
   if(error?.code==='23505')return json({error:'This moment slug is already used'},409);
   if(error?.message==='EDIT_CONFLICT')return json({error:'This moment has changed or is published. Reload, or archive it before deleting.'},409);
   console.error('Moments admin failed',{code:error?.code||error?.name});return json({error:'Unable to save or load moments.'},503);
 }
}
export const GET=handle;export const POST=handle;export const PUT=handle;export const DELETE=handle;
