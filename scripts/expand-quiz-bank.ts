import {expandQuizBank} from '../lib/quiz-bank-generator';
import {closeDatabase} from '../lib/cms/db';
async function main(){
 const args=process.argv.slice(2);
 const value=(name:string,defaultValue:number)=>{const i=args.indexOf(name);return i===-1?defaultValue:Number(args[i+1]);};
 try{console.log(await expandQuizBank(value('--target',500),value('--limit',500),args.includes('--dry-run')));}finally{await closeDatabase();}
}
main().catch(error=>{console.error('Quiz bank expansion failed:',error instanceof Error?error.message:'unknown');process.exitCode=1;});
