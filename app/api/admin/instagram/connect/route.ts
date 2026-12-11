import {randomBytes} from 'node:crypto';
import {NextRequest,NextResponse} from 'next/server';
import {isAdmin} from '../../../../../lib/neon/server';
import {sameOrigin} from '../../../../../lib/cms/auth';
import {instagramOAuthConfigured,instagramRedirectUri,instagramAuthorizeUrl} from '../../../../../lib/cms/instagram-connection';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'no-store'}});
export async function POST(req:NextRequest){
 if(!sameOrigin(req)||!await isAdmin())return json({error:'Sign in as admin to connect Instagram.'},403);
 if(req.nextUrl.origin!==new URL(instagramRedirectUri()).origin)return json({error:'Connect Instagram from the canonical website domain, not a preview.'},400);
 if(!instagramOAuthConfigured())return json({error:'Complete the Instagram app configuration in Vercel first.'},503);
 const state=randomBytes(32).toString('hex');const response=json({url:instagramAuthorizeUrl(state)});
 response.cookies.set('lens_instagram_oauth',state,{httpOnly:true,secure:true,sameSite:'lax',path:'/api/admin/instagram/callback/',maxAge:600});
 return response
}
