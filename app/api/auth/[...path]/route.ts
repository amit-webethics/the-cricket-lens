import {getNeonAuth,neonAuthConfigured} from '../../../../lib/neon/server';
export const dynamic='force-dynamic';
type Handler=ReturnType<ReturnType<typeof getNeonAuth>['handler']>;
function blocked(req:Request){const path=new URL(req.url).pathname.replace(/\/+$/,'').toLowerCase();return /\/api\/auth\/(?:sign-up(?:\/|$)|sign-in\/email-otp$)/.test(path)}
const deny=()=>Response.json({error:'Account creation is disabled.'},{status:403,headers:{'Cache-Control':'no-store'}});
const unavailable=()=>Response.json({error:'Authentication is not configured for this deployment.'},{status:503,headers:{'Cache-Control':'no-store'}});
export const GET:Handler['GET']=(...args)=>neonAuthConfigured()?getNeonAuth().handler().GET(...args):Promise.resolve(unavailable());
export const POST:Handler['POST']=(req,ctx)=>blocked(req)?Promise.resolve(deny()):neonAuthConfigured()?getNeonAuth().handler().POST(req,ctx):Promise.resolve(unavailable());
export const PUT:Handler['PUT']=(req,ctx)=>blocked(req)?Promise.resolve(deny()):neonAuthConfigured()?getNeonAuth().handler().PUT(req,ctx):Promise.resolve(unavailable());
export const DELETE:Handler['DELETE']=(...args)=>neonAuthConfigured()?getNeonAuth().handler().DELETE(...args):Promise.resolve(unavailable());
export const PATCH:Handler['PATCH']=(req,ctx)=>blocked(req)?Promise.resolve(deny()):neonAuthConfigured()?getNeonAuth().handler().PATCH(req,ctx):Promise.resolve(unavailable());
