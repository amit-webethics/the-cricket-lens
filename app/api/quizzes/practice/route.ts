import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {quizVisitor} from '../../../../lib/quiz-visitor';
import {sameOrigin} from '../../../../lib/cms/auth';
import {handlePractice} from '../../../../lib/quiz-practice';
import {QuizRequestError} from '../../../../lib/quiz-attempts';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'no-store'}});
export async function POST(req:NextRequest){
 if(!sameOrigin(req))return json({error:'Request origin is not allowed'},403);
 try{const raw=await req.text();if(Buffer.byteLength(raw)>8192)return json({error:'Request too large'},413);
 const visitor=quizVisitor(req.headers);
 return json(await handlePractice(JSON.parse(raw),visitor.ip||'unknown',visitor));
 }catch(e){if(e instanceof QuizRequestError)return json({error:e.message},e.status);if(e instanceof z.ZodError||e instanceof SyntaxError)return json({error:'Check quiz settings and answers.'},400);console.error('Practice request failed',e instanceof Error?e.name:'Unknown');return json({error:'Practice quiz is temporarily unavailable.'},503)}
}
