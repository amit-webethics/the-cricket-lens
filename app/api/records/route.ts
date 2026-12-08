import {NextRequest,NextResponse} from 'next/server';
import {parseRecordParams} from '../../../lib/cricket-records/view-contract';
import {readPublicRecords} from '../../../lib/cricket-records/public';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const noStore={'Cache-Control':'no-store'};
export async function GET(request:NextRequest){
 const parsed=parseRecordParams(request.nextUrl.searchParams);
 if(!parsed.success)return NextResponse.json({error:'Invalid record filters.'},{status:400,headers:noStore});
 try{
  const result=await readPublicRecords(parsed.data);
  return NextResponse.json(result,{headers:{'Cache-Control':'public, max-age=0, s-maxage=30'}});
 }catch{
  console.error('Public cricket records read failed');
  return NextResponse.json({error:'Records are temporarily unavailable.'},{status:503,headers:noStore});
 }
}
