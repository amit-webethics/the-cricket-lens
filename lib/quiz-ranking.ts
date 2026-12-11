import {challengeDate,dailyQuiz,quizzes,scoreQuiz} from './quizzes';
import type {Question} from './quizzes';
export function rankedQuiz(slug:string,now=new Date()){const period=slug==='daily'?challengeDate(now):'all-time';const quiz=slug==='daily'?dailyQuiz(period):quizzes.find(q=>q.slug===slug);return quiz?{quiz,period}:null}
export function publicQuestion(q:Question){return {id:q.id,prompt:q.prompt,options:q.options}}
export function reviewAnswer(q:Question,selected:number){return {...publicQuestion(q),selected,correct:q.correct,explanation:q.explanation,source:q.source}}
export function applyAnswer(questions:Question[],answers:number[],index:number,choice:number){
 if(!Number.isInteger(index)||index<0||index>=questions.length||!Number.isInteger(choice)||choice<0||choice>=questions[index].options.length)throw new Error('Invalid answer');
 if(index<answers.length){if(answers[index]!==choice)throw new Error('This answer is already locked');return answers}
 if(index!==answers.length)throw new Error('Answer the current question first');
 return [...answers,choice];
}
export function attemptView(questions:Question[],answers:number[],finished=answers.length===questions.length){return {total:questions.length,answered:answers.length,score:finished?scoreQuiz(questions,answers):null,question:finished?null:publicQuestion(questions[answers.length]),questions:finished?[]:questions.map(publicQuestion),review:[],finished}}
