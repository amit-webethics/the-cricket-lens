import {timingSafeEqual} from 'node:crypto';
import {NextRequest,NextResponse} from 'next/server';
import {isAdmin} from '../../../../../lib/neon/server';
import {absoluteUrl} from '../../../../../lib/seo';
import {exchangeInstagramCode,saveInstagramConnection,instagramRedirectUri} from '../../../../../lib/cms/instagram-connection';
import {accountFor,checkPublishingAccess} from '../../../../../lib/cms/instagram';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=60;
function done(status:string){const url=new URL(absoluteUrl('/admin/instagram/'));url.searchParams.set('connection',status);const res=NextResponse.redirect(url,303);res.headers.set('Cache-Control','no-store');res.headers.set('Referrer-Policy','no-referrer');res.cookies.set('lens_instagram_oauth','',{httpOnly:true,secure:true,sameSite:'lax',path:'/api/admin/instagram/callback/',maxAge:0});return res}
export async function GET(req:NextRequest){
 if(req.nextUrl.origin!==new URL(instagramRedirectUri()).origin||!await isAdmin())return done('admin_required');
 const expected=req.cookies.get('lens_instagram_oauth')?.value||'',received=req.nextUrl.searchParams.get('state')||'';
 if(!/^[a-f0-9]{64}$/.test(expected)||!/^[a-f0-9]{64}$/.test(received)||!timingSafeEqual(Buffer.from(expected,'hex'),Buffer.from(received,'hex')))return done('state_invalid');
 if(req.nextUrl.searchParams.has('error'))return done('denied');
 const code=req.nextUrl.searchParams.get('code');if(!code||code.length>4096)return done('denied');
 try{const result=await exchangeInstagramCode(code);const account=await accountFor(result.access_token);await checkPublishingAccess(result.access_token,account.id);await saveInstagramConnection(result.access_token,account,result.expires_in);return done('connected')}catch{ return done('authorization_failed') }
}
