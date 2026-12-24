import {isIP} from 'node:net';
export type QuizVisitor={ip:string|null;country:string|null};
export function quizVisitor(headers:Headers):QuizVisitor{
 const candidate=headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim()||headers.get('x-real-ip')?.trim()||'';
 const country=headers.get('x-vercel-ip-country')?.trim().toUpperCase()||'';
 return {ip:isIP(candidate)?candidate:null,country:/^[A-Z]{2}$/.test(country)?country:null};
}
