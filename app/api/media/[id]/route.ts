import {database} from '../../../../lib/cms/db';
import {z} from 'zod';
import sharp from 'sharp';
export const runtime='nodejs';
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;if(!z.uuid().safeParse(id).success)return new Response('Not found',{status:404});
 try{
  const rows=await database()`SELECT bytes,mime_type FROM cms_media WHERE id=${id}`;if(!rows.length)return new Response('Not found',{status:404});
  const original=new Uint8Array(rows[0].bytes);let bytes:Uint8Array=original;let mime=String(rows[0].mime_type);let optimized=false;
  const width=Number(new URL(request.url).searchParams.get('width'));
  if([480,640,960].includes(width)&&['image/png','image/jpeg','image/webp'].includes(mime)){
   try{const resized=await sharp(original,{limitInputPixels:40_000_000}).rotate().resize({width,withoutEnlargement:true}).webp({quality:80}).toBuffer();if(resized.length<original.length){bytes=new Uint8Array(resized);mime='image/webp';optimized=true}}catch{/* Keep a working original if conversion is unavailable. */}
  }
  return new Response(new Uint8Array(bytes),{headers:{'Content-Type':mime,'Cache-Control':optimized?'public,max-age=3600,s-maxage=86400':'public,max-age=3600','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}});
 }catch{return new Response('Media unavailable',{status:503})}
}
