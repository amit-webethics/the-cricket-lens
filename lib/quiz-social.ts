import {quizzes,dailyQuiz,challengeDate} from './quizzes';
export function quizSocialItem(slug:string,date?:string){
 if(slug==='daily'&&date&&(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date+'T00:00:00Z'))||new Date(date+'T00:00:00Z').toISOString().slice(0,10)!==date))return null;
 const period=slug==='daily'?(date||challengeDate()):undefined;
 const quiz=slug==='daily'?dailyQuiz(period):quizzes.find(q=>q.slug===slug);
 if(!quiz)return null;
 const cover='/api/quiz-share/'+encodeURIComponent(slug)+'/'+(period?'?date='+encodeURIComponent(period):'');
 return {id:'quiz:'+slug,kind:'quiz' as const,title:quiz.title,slug,description:quiz.questions.length+' questions. Beat the clock and challenge your cricket knowledge.',cover,date:period,count:quiz.questions.length};
}
export function quizSocialItems(){return ['daily',...quizzes.map(q=>q.slug)].map(slug=>quizSocialItem(slug)!)}

import {getPlayableQuiz,publicQuizzes,currentDaily} from './quiz-catalog';
function liveSocial(quiz:import('./quizzes').Quiz,period?:string){
 return {id:'quiz:'+quiz.slug,kind:'quiz' as const,title:quiz.title,slug:quiz.slug,description:quiz.questions.length+' questions. Beat the clock and challenge your cricket knowledge.',cover:'/api/quiz-share/'+encodeURIComponent(quiz.slug)+'/'+(period?'?date='+encodeURIComponent(period):''),date:period,count:quiz.questions.length};
}
export async function liveQuizSocialItem(slug:string,date?:string){
 if(slug==='daily'&&date&&date!==challengeDate())return null;
 const item=await getPlayableQuiz(slug);return item?liveSocial(item.quiz,slug==='daily'?item.period:undefined):null;
}
export async function liveQuizSocialItems(){const [daily,rapid,quizzes]=await Promise.all([currentDaily(),getPlayableQuiz('quick-play'),publicQuizzes()]);return [...(daily?[liveSocial(daily.quiz,daily.period)]:[]),...(rapid?[liveSocial(rapid.quiz)]:[]),...quizzes.map(q=>liveSocial(q))]}
