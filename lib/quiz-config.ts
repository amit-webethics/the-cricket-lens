import {z} from 'zod';
import {database} from './cms/db';
import {quizzes} from './quizzes';
import {QUIZ_DURATION_SECONDS} from './quiz-timing';
const slugs=['daily',...quizzes.map(q=>q.slug)];
const schema=z.object({slug:z.string().refine(s=>slugs.includes(s),'Unknown quiz'),durationSeconds:z.number().int().min(15).max(600)});
export async function quizDuration(slug:string){
 const [row]=await database()<{duration_seconds:number}[]>`SELECT duration_seconds FROM quiz_config WHERE slug=${slug}`;
 return row?.duration_seconds??QUIZ_DURATION_SECONDS;
}
export async function listQuizConfig(){
 const rows=await database()<{slug:string;duration_seconds:number}[]>`SELECT slug,duration_seconds FROM quiz_config`;
 const durations=new Map(rows.map(r=>[r.slug,r.duration_seconds]));
 return [{slug:'daily',title:'Daily Cricket Challenge',count:10},...quizzes.map(q=>({slug:q.slug,title:q.title,count:q.questions.length}))].map(q=>({...q,durationSeconds:durations.get(q.slug)??QUIZ_DURATION_SECONDS}));
}
export async function saveQuizConfig(input:unknown){
 const data=schema.parse(input);
 await database()`INSERT INTO quiz_config(slug,duration_seconds) VALUES(${data.slug},${data.durationSeconds}) ON CONFLICT(slug) DO UPDATE SET duration_seconds=excluded.duration_seconds`;
 return data;
}
