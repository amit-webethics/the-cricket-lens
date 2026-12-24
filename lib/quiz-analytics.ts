// Only aggregate quiz behaviour is sent; never send names, emails or session tokens.
type QuizEvent='quiz_start'|'quiz_complete'|'quiz_share'|'quiz_leaderboard_join';
export function quizEvent(event:QuizEvent,quiz:string,details:Record<string,string|number|boolean>={}){
 if(typeof window==='undefined')return;
 try{if(window.localStorage.getItem('criclens-exclude-analytics')==='1')return}catch{}
 const w=window as Window & {dataLayer?:unknown[]};
 (w.dataLayer??=[]).push({event,quiz_slug:quiz,...details});
}
export function shareQuizUrl(path:string,source='quiz_result'){
 const url=new URL(path,'https://thecriclens.com');url.searchParams.set('utm_source',source);url.searchParams.set('utm_medium','social');url.searchParams.set('utm_campaign','cricket_quizzes');return url.toString();
}
