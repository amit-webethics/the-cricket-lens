import {notFound,permanentRedirect} from 'next/navigation';
const formats:Record<string,number>={test:1,odi:2,t20i:3};
export default async function FormatRecords({params}:{params:Promise<{format:string}>}){
 const {format}=await params;
 if(!formats[format])notFound();
 permanentRedirect('/records/?matchType='+formats[format]);
}
