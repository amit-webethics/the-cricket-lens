// Version the storage key by date and ordered question IDs so old answers cannot match a changed set.
export function dailyStorageKey(date:string,ids:readonly string[]){return 'criclens-quiz-v1:'+date+':'+ids.join(',')}
export function validSavedAnswers(value:unknown,optionCounts:readonly number[]):value is number[]{return Array.isArray(value)&&value.length===optionCounts.length&&value.every((answer,i)=>Number.isInteger(answer)&&answer>=0&&answer<optionCounts[i])}
