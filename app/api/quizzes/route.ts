import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {unstable_cache,revalidateTag} from 'next/cache';
import {quizWeek} from '../../../lib/quiz-week';
import {challengeDate} from '../../../lib/quizzes';
import {quizVisitor} from '../../../lib/quiz-visitor';
import {sameOrigin} from '../../../lib/cms/auth';
import {handleQuizRequest,getLeaderboard,QuizRequestError} from '../../../lib/quiz-attempts';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'no-store'}});
function failure(error:unknown){if(error instanceof QuizRequestError)return json({error:error.message},error.status);if(error instanceof z.ZodError)return json({error:'Check your display name and quiz consent.'},400);console.error('Quiz request failed',error instanceof Error?error.name:'Unknown');return json({error:'The quiz service is temporarily unavailable.'},503)}
// Only public ranking rows are cached. Include the IST challenge date in the key.
// Result claims/completions and admin moderation invalidate immediately. The longer
// fallback TTL avoids waking an idle compute just to re-read unchanged rankings.
const cachedLeaderboard=unstable_cache(async(slug:string,period:string)=>{
 const result=await getLeaderboard(slug);
 if(result.period!==period)throw new QuizRequestError('Rankings are refreshing. Try again.',503);
 return result;
},['public-leaderboard-v4'],{tags:['quiz:leaderboard','quiz:catalog'],revalidate:21600});
export async function GET(req:NextRequest){try{const slug=req.nextUrl.searchParams.get('quiz')||'daily';return json(await cachedLeaderboard(slug,(slug==='daily'||slug==='champions')?challengeDate():slug==='weekly'?quizWeek(challengeDate()).period:'all-time'))}catch(e){return failure(e)}}
export async function POST(req:NextRequest){if(!sameOrigin(req))return json({error:'Request origin is not allowed'},403);try{if(Number(req.headers.get('content-length')||0)>8192)return json({error:'Request too large'},413);const raw=await req.text();if(Buffer.byteLength(raw)>8192)return json({error:'Request too large'},413);let input:unknown;try{input=JSON.parse(raw)}catch{return json({error:'Invalid request'},400)}const visitor=quizVisitor(req.headers);const result=await handleQuizRequest(input,visitor.ip||'unknown',visitor);if(result.leaderboardChanged)revalidateTag('quiz:leaderboard',{expire:0});return json(result)}catch(e){return failure(e)}}
