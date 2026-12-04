import {createNeonAuth} from '@neondatabase/auth/next/server';
import {authorizeUser} from './authorization';

let auth:ReturnType<typeof createNeonAuth>|undefined;
export function neonAuthConfigured(){
 return !!process.env.NEON_AUTH_BASE_URL?.trim()&&!!process.env.NEON_AUTH_COOKIE_SECRET?.trim();
}
// Next.js imports route modules during build. Initialize only at request time;
// never substitute a dummy cookie secret or bypass admin authorization.
export function getNeonAuth(){
 if(!neonAuthConfigured())throw new Error('Neon Auth is not configured');
 return auth??=createNeonAuth({
  baseUrl:process.env.NEON_AUTH_BASE_URL!,
  cookies:{secret:process.env.NEON_AUTH_COOKIE_SECRET!}
 });
}
export async function isAdmin(){
 try{
  if(!neonAuthConfigured())return false;
  const {data}=await getNeonAuth().getSession({query:{disableCookieCache:true}});
  return await authorizeUser(data?.user);
 }catch{return false;}
}
