// Browser-only participation streak: never used for public rankings.
export function nextQuizStreak(previous:{day:string;count:number}|null,day:string){
 if(previous?.day===day)return previous;
 const yesterday=new Date(Date.parse(day+'T00:00:00Z')-86400000).toISOString().slice(0,10);
 return {day,count:previous?.day===yesterday?Math.max(1,previous.count)+1:1};
}
