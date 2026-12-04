import {NextRequest,NextResponse} from 'next/server';
import {runRecordsQueue,seedRecordsQueue} from '../../../../lib/cricket-records/queue';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=300;
export async function GET(request:NextRequest){
 const secret=process.env.CRON_SECRET;
 if(!secret||request.headers.get('authorization')!==`Bearer ${secret}`)return NextResponse.json({error:'Unauthorized'},{status:401});
 if(process.env.CRICKET_RECORDS_ENABLED!=='true')return NextResponse.json({ok:true,reason:'Records imports disabled'});
 try{
  await seedRecordsQueue();
  return NextResponse.json({ok:true,...await runRecordsQueue(90,210000)});
 }catch{console.error('Records cron failed');return NextResponse.json({error:'Records cron failed'},{status:500});}
}
