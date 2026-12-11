// Shared default until per-quiz admin configuration is introduced.
export const QUIZ_DURATION_SECONDS=60;
export function remainingQuizMs(deadline:Date|string,now=Date.now()){
 return Math.max(0,Date.parse(typeof deadline==='string'?deadline:deadline.toISOString())-now);
}
export function elapsedQuizMs(deadline:Date|string,now=Date.now()){
 return Math.min(QUIZ_DURATION_SECONDS*1000,Math.max(0,QUIZ_DURATION_SECONDS*1000-remainingQuizMs(deadline,now)));
}
