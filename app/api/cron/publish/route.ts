import {revalidateTag} from 'next/cache';
import {NextRequest,NextResponse} from 'next/server';
import {publishDueEntries} from '../../../../lib/cms/db';
import {expandQuizBank} from '../../../../lib/quiz-bank-generator';
import {expireQuizIps} from '../../../../lib/quiz-admin-report';
export const dynamic='force-dynamic';
export const maxDuration=60;
export async function GET(request:NextRequest){
 const secret=process.env.CRON_SECRET;
 if(!secret||request.headers.get('authorization')!==`Bearer ${secret}`)return NextResponse.json({error:'Unauthorized'},{status:401});
 let published:Awaited<ReturnType<typeof publishDueEntries>>=[];let quizBank:Awaited<ReturnType<typeof expandQuizBank>>|null=null;
 const errors:string[]=[];
 try{published=await publishDueEntries();for(const kind of new Set(published.map(p=>p.kind)))revalidateTag('cms:'+kind,{expire:0});}catch{errors.push('scheduled publishing');console.error('Scheduled publishing failed');}
 try{quizBank=await expandQuizBank(750,20);if(quizBank.added)revalidateTag('quiz:catalog',{expire:0});}catch{errors.push('quiz bank');console.error('Scheduled quiz bank expansion failed');}
 try{await expireQuizIps();}catch{errors.push('quiz IP retention');console.error('Scheduled quiz IP retention failed');}
 return NextResponse.json({ok:!errors.length,count:published.length,published,quizBank,errors},{status:errors.length?500:200});
}
