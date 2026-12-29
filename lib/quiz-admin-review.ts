// The review uses the attempt's immutable question snapshot, never today's question bank.
export type ReviewOutcome='Correct'|'Incorrect'|'Unanswered'|'Unavailable';
export type ReviewQuestion={number:number;prompt:string;options:string[];selected:number|null;correct:number|null;outcome:ReviewOutcome};
export type AttemptReview={questions:ReviewQuestion[];correct:number;incorrect:number;unanswered:number;unavailable:number;answersAvailable:boolean;verifiedScore:number|null};
function validIndex(value:unknown,options:string[]):value is number{
 return typeof value==='number'&&Number.isInteger(value)&&value>=0&&value<options.length;
}
export function buildAttemptReview(questionData:unknown,answerData:unknown):AttemptReview{
 const snapshots=Array.isArray(questionData)?questionData:[],answers=Array.isArray(answerData)?answerData:null;
 const questions:ReviewQuestion[]=snapshots.map((raw,index)=>{
  const q=raw&&typeof raw==='object'?raw:{};
  const options=Array.isArray(q.options)&&q.options.every((v:unknown)=>typeof v==='string')?q.options as string[]:[];
  const correct=validIndex(q.correct,options)?q.correct:null;
  const choice=answers?.[index],selected=validIndex(choice,options)?choice:null;
  const outcome:ReviewOutcome=answers===null||correct===null?'Unavailable':choice===null||choice===undefined?'Unanswered':selected===null?'Unavailable':selected===correct?'Correct':'Incorrect';
  return {number:index+1,prompt:typeof q.prompt==='string'?q.prompt:'Question text unavailable',options,selected,correct,outcome};
 });
 const count=(outcome:ReviewOutcome)=>questions.filter(q=>q.outcome===outcome).length;
 const correct=count('Correct'),incorrect=count('Incorrect'),unanswered=count('Unanswered'),unavailable=count('Unavailable');
 return {questions,correct,incorrect,unanswered,unavailable,answersAvailable:answers!==null,verifiedScore:answers!==null&&questions.length>0&&unavailable===0?correct:null};
}
