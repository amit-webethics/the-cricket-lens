// Default for quizzes without an explicit admin time limit.
export const QUIZ_DURATION_SECONDS=60;
export function remainingQuizMs(deadline:Date|string,now=Date.now()){
 return Math.max(0,Date.parse(typeof deadline==='string'?deadline:deadline.toISOString())-now);
}
export function elapsedQuizMs(deadline:Date|string,now=Date.now(),durationSeconds=QUIZ_DURATION_SECONDS){
 return Math.min(durationSeconds*1000,Math.max(0,durationSeconds*1000-remainingQuizMs(deadline,now)));
}
