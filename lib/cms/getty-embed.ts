// Never render pasted HTML. Extract only the official Getty viewer URL and dimensions.
export type GettyEmbed = {src:string;href:string;width:number;height:number};
export const MAX_GETTY_EMBED_LENGTH=8000;
function attribute(tag:string,name:string):string|null{
 const pattern=new RegExp("(?:^|\\s)"+name+"\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)')","gi");
 const matches=[...tag.matchAll(pattern)];
 return matches.length===1?(matches[0][1]??matches[0][2]).replace(/&amp;/gi,'&'):null;
}
export function parseGettyEmbed(code:unknown):GettyEmbed|null{
 if(typeof code!=='string'||!code.trim()||code.length>MAX_GETTY_EMBED_LENGTH)return null;
 const frames=[...code.matchAll(/<iframe\b[^>]*>/gi)];
 if(frames.length!==1)return null;
 const tag=frames[0][0];
 const raw=attribute(tag,'src'),w=attribute(tag,'width'),h=attribute(tag,'height');
 if(!raw||!w||!h||!/^\d{1,4}$/.test(w)||!/^\d{1,4}$/.test(h))return null;
 const width=Number(w),height=Number(h);
 if(width<100||height<100||width>3000||height>3000||height/width>4||width/height>5)return null;
 const src=raw.startsWith('//')?'https:'+raw:raw;
 // Reject alternate ports, credentials, control characters and deceptive hostnames.
 if(!/^https:\/\/embed\.gettyimages\.com\/embed\/\d+\?/i.test(src)||/[\s<>"'\\]/.test(src))return null;
 try{
  const url=new URL(src);
  const match=url.pathname.match(/^\/embed\/(\d+)$/);
  if(url.origin!=='https://embed.gettyimages.com'||url.username||url.password||url.hash||!match)return null;
  if(!url.searchParams.get('et')||!url.searchParams.get('sig')||url.searchParams.get('caption')!=='true')return null;
  if(['et','sig','caption'].some(k=>url.searchParams.getAll(k).length!==1))return null;
  const href='https://www.gettyimages.com/detail/'+match[1];
  // Require the matching official attribution link from the supplied embed.
  const links=[...code.matchAll(/<a\b[^>]*>/gi)].map(m=>attribute(m[0],'href'));
  if(!links.includes(href))return null;
  return {src,href,width,height};
 }catch{return null;}
}
