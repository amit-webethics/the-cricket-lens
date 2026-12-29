import {createHash} from 'node:crypto';
import {z} from 'zod';
import type {Question} from './quizzes';
export const durationSchema=z.number().int().min(15).max(600);
export const difficultySchema=z.enum(['easy','medium','hard','mixed']);
export const slugSchema=z.string().min(2).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).refine(s=>!['daily','weekly','leaderboard','quick-play','overall','champions','countries'].includes(s),'Reserved quiz slug');
export const questionFields=z.object({prompt:z.string().trim().min(5).max(240),options:z.array(z.string().trim().min(1).max(160)).length(4).refine(a=>new Set(a.map(x=>x.toLowerCase())).size===4,'Answer options must be distinct'),correct:z.number().int().min(0).max(3),category:z.string().trim().min(1).max(80),difficulty:difficultySchema,source:z.url().refine(s=>s.startsWith('https://'),'Use an HTTPS verification source').max(1000),active:z.boolean().default(false)});
export const questionSaveSchema=questionFields.extend({id:z.string().max(100).optional(),revision:z.number().int().positive().optional()});
export const questionImportSchema=z.array(questionFields.omit({active:true})).min(1).max(500);
export const selectionSchema=z.array(z.string().min(1).max(100)).min(5).max(20).refine(ids=>new Set(ids).size===ids.length,'Choose distinct questions');
export const quizSaveSchema=z.object({slug:slugSchema,title:z.string().trim().min(3).max(100),topic:z.string().trim().min(1).max(80),difficulty:difficultySchema,description:z.string().trim().min(5).max(600),status:z.enum(['draft','published','archived']),publishAt:z.iso.datetime({offset:true}).nullable(),durationSeconds:durationSchema,questionIds:selectionSchema,revision:z.number().int().positive().optional()});
export const daySchema=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(s=>Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s,'Invalid challenge date');
export const dailySaveSchema=z.object({day:daySchema,questionIds:selectionSchema,durationSeconds:durationSchema});
export function dailySelection(bank:Question[],day:string,count=10){
 const weight=(id:string)=>createHash('sha256').update(day+':'+id).digest('hex');
 return [...bank].sort((a,b)=>weight(a.id).localeCompare(weight(b.id))||a.id.localeCompare(b.id)).slice(0,count);
}
