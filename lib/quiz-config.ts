import {z} from 'zod';
import {database} from './cms/db';
import {QUIZ_DURATION_SECONDS} from './quiz-timing';
import {durationSchema} from './quiz-catalog-rules';
import {listCatalog} from './quiz-catalog';
const schema=z.object({slug:z.string().max(80),durationSeconds:durationSchema});
export async function quizDuration(slug:string){
 const sql=database();
 const [row]=slug==='daily'?await sql<{duration_seconds:number}[]>`SELECT duration_seconds FROM quiz_config WHERE slug='daily'`:await sql<{duration_seconds:number}[]>`SELECT duration_seconds FROM quiz_catalog WHERE slug=${slug}`;
 return row?.duration_seconds??QUIZ_DURATION_SECONDS;
}
export async function listQuizConfig(){
 const items=await listCatalog();
 return [{slug:'daily',title:'Daily Cricket Challenge',count:10,durationSeconds:await quizDuration('daily')},...items.map(q=>({slug:q.slug,title:q.title,count:q.questionIds.length,durationSeconds:q.durationSeconds}))];
}
export async function saveQuizConfig(input:unknown){
 const data=schema.parse(input);const sql=database();
 if(data.slug==='daily')await sql`INSERT INTO quiz_config(slug,duration_seconds) VALUES('daily',${data.durationSeconds}) ON CONFLICT(slug) DO UPDATE SET duration_seconds=excluded.duration_seconds`;
 else {const rows=await sql`UPDATE quiz_catalog SET duration_seconds=${data.durationSeconds},revision=revision+1,updated_at=now() WHERE slug=${data.slug} AND status<>'archived' RETURNING slug`;if(!rows.length)throw new Error('Choose an existing, non-archived quiz.');}
 return data;
}
