import {z} from 'zod';
import type {Question} from './quizzes';
export const practiceSettings=z.object({category:z.string().trim().min(1).max(80),difficulty:z.enum(['mixed','easy','medium','hard']),count:z.union([z.literal(5),z.literal(10),z.literal(15),z.literal(20)]),time:z.union([z.literal(10),z.literal(15),z.literal(20),z.literal(30)])});
export type PracticeSettings=z.infer<typeof practiceSettings>;
export function practiceResult(questions:Question[],answers:(number|null)[],elapsedMs:number){
 const answered=answers.filter(a=>a!==null).length;
 const correct=questions.reduce((n,q,i)=>n+(answers[i]===q.correct?1:0),0);
 return {score:correct,total:questions.length,answered,wrong:answered-correct,skipped:questions.length-answered,elapsedMs};
}
