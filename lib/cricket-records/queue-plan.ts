import {initialDatasets,recordTeams,type DatasetInput} from './contract';
export type QueueItem=DatasetInput&{priority:number;refreshDays:number};
export function initialQueue(currentYear:number):QueueItem[]{
 const jobs:QueueItem[]=[];
 const add=(input:DatasetInput,priority:number,refreshDays:number)=>jobs.push({...input,priority,refreshDays});
 const base=initialDatasets();
 for(const x of base)add(x,0,7);
 for(const x of initialDatasets(currentYear))add(x,10,7);
 const firstYear={1:1877,2:1971,3:2005};
 // Initial historical expansion: five completed calendar years, then older years.
 for(let year=currentYear-1;year>=1877;year--){
  for(const x of base)if(year>=firstYear[x.matchType])add({...x,year},year>=currentYear-5?20:50,365);
 }
 for(const x of base){
  for(const t of recordTeams){
   add({...x,team:t.id},30,30);
   add({...x,opponent:t.id},31,30);
   add({...x,year:currentYear,team:t.id},40,30);
   add({...x,year:currentYear,opponent:t.id},41,30);
   for(const o of recordTeams)if(t.id!==o.id)add({...x,team:t.id,opponent:o.id},60,90);
  }
 }
 return jobs;
}
// Unimported selections are prioritized over refreshes; overdue refreshes still
// receive their own reserved slice of the worker batch.
export function retryDelayHours(failures:number){return Math.min(24*30,24*2**Math.min(Math.max(failures-1,0),5));}
