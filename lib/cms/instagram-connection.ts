import {createCipheriv,createDecipheriv,randomBytes} from 'node:crypto';
import {z} from 'zod';
import {database} from './db';
import {absoluteUrl} from '../seo';
export const instagramRedirectUri=()=>absoluteUrl('/api/admin/instagram/callback/');
const key=()=>{const encoded=process.env.INSTAGRAM_TOKEN_ENCRYPTION_KEY?.trim()||'';if(!/^[A-Za-z0-9+/]{43}=$/.test(encoded))return null;const bytes=Buffer.from(encoded,'base64');return bytes.length===32?bytes:null};
export function instagramOAuthConfigured(){return !!(process.env.INSTAGRAM_APP_ID?.trim()&&process.env.INSTAGRAM_APP_SECRET?.trim()&&key())}
export function instagramEnvironmentStatus(){return {appId:!!process.env.INSTAGRAM_APP_ID?.trim(),appSecret:!!process.env.INSTAGRAM_APP_SECRET?.trim(),encryptionKey:!!key(),redirectUri:instagramRedirectUri()}}
export function sealToken(token:string,secret:Buffer){const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',secret,iv);cipher.setAAD(Buffer.from('thecriclens:instagram:v1'));const encrypted=Buffer.concat([cipher.update(token,'utf8'),cipher.final()]);return [iv,cipher.getAuthTag(),encrypted].map(b=>b.toString('base64url')).join('.')}
export function openToken(value:string,secret:Buffer){const parts=value.split('.');if(parts.length!==3)throw Error('Invalid encrypted Instagram credential');const [iv,tag,body]=parts.map(v=>Buffer.from(v,'base64url'));const decipher=createDecipheriv('aes-256-gcm',secret,iv);decipher.setAAD(Buffer.from('thecriclens:instagram:v1'));decipher.setAuthTag(tag);return Buffer.concat([decipher.update(body),decipher.final()]).toString('utf8')}
type Row={encrypted_token:string|null;account_id:string|null;username:string|null;expires_at:Date|null};
async function stored():Promise<Row|undefined>{const sql=database();try{const [row]=await sql<Row[]>`SELECT encrypted_token,account_id,username,expires_at FROM instagram_connection WHERE singleton=true`;return row}catch(e){if((e as {code?:string}).code==='42P01'&&!instagramOAuthConfigured())return undefined;throw e}}
export async function connectionToken(){const row=await stored();if(!row)return {token:process.env.INSTAGRAM_ACCESS_TOKEN?.trim()||null,source:'environment' as const,expiresAt:null};if(!row.encrypted_token)return {token:null,source:'disconnected' as const,expiresAt:null};const secret=key();if(!secret)throw Error('Instagram encryption key is missing. Restore it or reconnect.');const expiresAt=row.expires_at?new Date(row.expires_at).toISOString():null;return {token:openToken(row.encrypted_token,secret),source:'oauth' as const,expiresAt}}
export async function saveInstagramConnection(token:string,account:{id:string;username:string},expiresIn:number){const secret=key();if(!secret)throw Error('Instagram encryption key is missing');const encrypted=sealToken(token,secret);const expires=new Date(Date.now()+expiresIn*1000);await database()`INSERT INTO instagram_connection(singleton,encrypted_token,account_id,username,expires_at) VALUES(true,${encrypted},${account.id},${account.username},${expires}) ON CONFLICT(singleton) DO UPDATE SET encrypted_token=excluded.encrypted_token,account_id=excluded.account_id,username=excluded.username,expires_at=excluded.expires_at,updated_at=now()`}
export async function disconnectInstagram(){await database()`INSERT INTO instagram_connection(singleton) VALUES(true) ON CONFLICT(singleton) DO UPDATE SET encrypted_token=NULL,account_id=NULL,username=NULL,expires_at=NULL,updated_at=now()`}
export function instagramAuthorizeUrl(state:string){const url=new URL('https://www.instagram.com/oauth/authorize');url.search=new URLSearchParams({client_id:process.env.INSTAGRAM_APP_ID!.trim(),redirect_uri:instagramRedirectUri(),response_type:'code',scope:'instagram_business_basic,instagram_business_content_publish',state,enable_fb_login:'0',force_authentication:'1'}).toString();return url.toString()}
const shortSchema=z.object({access_token:z.string().min(1),user_id:z.union([z.string(),z.number()]).optional()});
const longSchema=z.object({access_token:z.string().min(1),expires_in:z.number().int().positive().max(90*86400)});
export async function exchangeInstagramCode(code:string){
 if(!instagramOAuthConfigured())throw Error('Instagram app setup is incomplete');
 const shortResponse=await fetch('https://api.instagram.com/oauth/access_token',{method:'POST',body:new URLSearchParams({client_id:process.env.INSTAGRAM_APP_ID!.trim(),client_secret:process.env.INSTAGRAM_APP_SECRET!.trim(),grant_type:'authorization_code',redirect_uri:instagramRedirectUri(),code}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
 if(!shortResponse.ok)throw Error('Instagram authorization code exchange failed');
 const raw:unknown=await shortResponse.json();const wrapped=z.object({data:z.array(shortSchema).length(1)}).safeParse(raw);const short=wrapped.success?wrapped.data.data[0]:shortSchema.parse(raw);
 const url=new URL('https://graph.instagram.com/access_token');url.search=new URLSearchParams({grant_type:'ig_exchange_token',client_secret:process.env.INSTAGRAM_APP_SECRET!.trim(),access_token:short.access_token}).toString();
 const longResponse=await fetch(url,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});if(!longResponse.ok)throw Error('Instagram long-lived token exchange failed');
 return longSchema.parse(await longResponse.json())
}
