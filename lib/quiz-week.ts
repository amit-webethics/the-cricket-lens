// Week boundaries use the IST challenge date, not the server's local timezone.
export function quizWeek(day:string){
 const date=new Date(day+'T00:00:00Z');date.setUTCDate(date.getUTCDate()-(date.getUTCDay()+6)%7);
 const start=date.toISOString().slice(0,10);date.setUTCDate(date.getUTCDate()+6);
 const end=date.toISOString().slice(0,10);return {start,end,period:start+' – '+end};
}
