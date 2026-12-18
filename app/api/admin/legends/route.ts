import {NextRequest,NextResponse} from 'next/server';
import {revalidateTag} from 'next/cache';
import {z} from 'zod';
import {sameOrigin} from '../../../../lib/cms/auth';
import {isAdmin} from '../../../../lib/neon/server';
import {listLegends,getLegend,saveLegend} from '../../../../lib/legends/store';
import {legendCacheTag} from '../../../../lib/legends/schema';
export const runtime='nodejs';
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'no-store'}});
async function handle(req:NextRequest){
  try{
    if(req.method!=='GET'&&!sameOrigin(req))return json({error:'Request origin is not allowed'},403);
    if(!await isAdmin())return json({error:'Sign in with the authorised admin account'},401);
    if(req.method==='GET'){const id=req.nextUrl.searchParams.get('id');if(!id)return json({items:await listLegends()});const item=await getLegend(z.uuid().parse(id));return item?json({item}):json({error:'Profile not found'},404);}
    const raw=await req.text();
    if(Buffer.byteLength(raw)>1_500_000)return json({error:'Keep profile content below 1.5 MB; upload photos through the Media Library.'},413);
    const body=JSON.parse(raw);
    const identity=req.method==='PUT'?z.object({id:z.uuid(),revision:z.number().int().positive()}).parse(body):undefined;
    const {item,previousPublic}=await saveLegend(body.data,identity?.id,identity?.revision);
    if(previousPublic||item.status==='published'){
      revalidateTag('cms:legends-index',{expire:0});
      const tags=new Set([...(previousPublic?[legendCacheTag(previousPublic)]:[]),...(item.status==='published'?[legendCacheTag(item)]:[])]);
      for(const tag of tags)revalidateTag(tag,{expire:0});
    }
    return json({item},req.method==='POST'?201:200);
  }catch(error:any){
    if(error instanceof z.ZodError)return json({error:error.issues.map(issue=>issue.path.join('.')+': '+issue.message).join('\n')},400);
    if(error instanceof SyntaxError)return json({error:'Invalid JSON'},400);
    if(error?.code==='23505')return json({error:'This profile slug is already used in the collection'},409);
    if(error?.message==='EDIT_CONFLICT')return json({error:'The profile has changed. Reload and try again.'},409);
    console.error('Legends admin failed',{code:error?.code||error?.name});
    return json({error:'Unable to save or load legends. Check the database migration.'},503);
  }
}
export const GET=handle;export const POST=handle;export const PUT=handle;
