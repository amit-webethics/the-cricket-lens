import {NextRequest} from 'next/server';
import sharp from 'sharp';
import {liveQuizSocialItem} from '../../../../lib/quiz-social';
export const runtime='nodejs';
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]||c));
function wrap(s:string){const lines:string[]=[];for(const word of s.split(/\s+/)){const last=lines.length-1;if(last<0||lines[last].length+word.length+1>22)lines.push(word);else lines[last]+=' '+word}return lines.slice(0,4)}
export async function GET(req:NextRequest,{params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;const item=await liveQuizSocialItem(slug,req.nextUrl.searchParams.get('date')||undefined);if(!item)return new Response('Quiz not found',{status:404});
 const lines=wrap(item.title.toUpperCase());
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350"><rect width="1080" height="1350" fill="#101d32"/><rect x="36" y="36" width="1008" height="1278" rx="36" fill="none" stroke="#64748b" stroke-width="3"/><rect x="85" y="107" width="910" height="8" rx="4" fill="#fbbf24"/><g font-family="Arial, sans-serif" text-anchor="middle"><text x="540" y="192" font-size="44" font-weight="bold" fill="#fff">THE CRIC LENS</text><text x="540" y="265" font-size="30" letter-spacing="4" fill="#fbbf24">CRICKET QUIZ</text><circle cx="540" cy="392" r="74" fill="#173c35" stroke="#4ade80" stroke-width="4"/><path d="M505 392l24 24 47-55" fill="none" stroke="#4ade80" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>'+lines.map((line,i)=>'<text x="540" y="'+(540+i*76)+'" font-size="60" font-weight="bold" fill="#fff">'+esc(line)+'</text>').join('')+'<text x="540" y="875" font-size="43" font-weight="bold" fill="#fbbf24">'+item.count+' QUESTIONS</text><text x="540" y="945" font-size="37" fill="#e2e8f0">BEAT THE CLOCK</text><rect x="150" y="1020" width="780" height="110" rx="24" fill="#15803d"/><text x="540" y="1090" font-size="42" font-weight="bold" fill="#fff">PLAY NOW • LINK IN BIO</text><text x="540" y="1200" font-size="36" fill="#e2e8f0">thecriclens.com</text>'+(item.date?'<text x="540" y="1260" font-size="25" fill="#94a3b8">'+esc(item.date)+' · IST</text>':'')+'</g></svg>';
 const image=await sharp(Buffer.from(svg)).jpeg({quality:88}).toBuffer();
 return new Response(new Uint8Array(image),{headers:{'Content-Type':'image/jpeg','Cache-Control':item.date?'public, max-age=3600':'public, max-age=300'}});
}
