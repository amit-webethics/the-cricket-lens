import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {sameOrigin} from '../../../lib/cms/auth';
import {handleQuizRequest,getLeaderboard,QuizRequestError} from '../../../lib/quiz-attempts';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'no-store'}});
function failure(error:unknown){if(error instanceof QuizRequestError)return json({error:error.message},error.status);if(error instanceof z.ZodError)return json({error:'Check your name, email and quiz consent.'},400);console.error('Quiz request failed',error instanceof Error?error.name:'Unknown');return json({error:'The quiz service is temporarily unavailable.'},503)}
export async function GET(req:NextRequest){try{return NextResponse.json(await getLeaderboard(req.nextUrl.searchParams.get('quiz')||'daily'),{headers:{'Cache-Control':'public, max-age=0, s-maxage=30'}})}catch(e){return failure(e)}}
export async function POST(req:NextRequest){if(!sameOrigin(req))return json({error:'Request origin is not allowed'},403);try{if(Number(req.headers.get('content-length')||0)>8192)return json({error:'Request too large'},413);const raw=await req.text();if(Buffer.byteLength(raw)>8192)return json({error:'Request too large'},413);let input:unknown;try{input=JSON.parse(raw)}catch{return json({error:'Invalid request'},400)}const ip=req.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim()||req.headers.get('x-real-ip')||'unknown';return json(await handleQuizRequest(input,ip))}catch(e){return failure(e)}}
