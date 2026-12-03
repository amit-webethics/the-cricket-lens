import type {Metadata} from 'next';
export const SITE_URL=(process.env.NEXT_PUBLIC_SITE_URL||'https://thecriclens.com').replace(/\/$/,'');
export function absoluteUrl(path:string){return new URL(path.startsWith('/')?path:'/'+path,SITE_URL).toString();}
export function seoKeywords(item:{seoKeywords?:string|string[];tags?:string[];category?:string;series?:string}):string[]{const raw=Array.isArray(item.seoKeywords)?item.seoKeywords:typeof item.seoKeywords==='string'?item.seoKeywords.split(','):[];return [...new Set([...raw,...(item.tags||[]),item.series||'',item.category||''].map(x=>x.trim()).filter(Boolean))].slice(0,20);}
function storyImageUrl(image?:string){
 if(!image)return undefined;
 const url=new URL(image,SITE_URL);
 // Local media URLs are served at the trailing-slash route used by crawlers.
 if(url.origin===new URL(SITE_URL).origin&&/^\/api\/media\/[0-9a-f-]+$/i.test(url.pathname))url.pathname+='/';
 return url.toString();
}
export const SOCIAL_IMAGE_WIDTH = 1200;
export const SOCIAL_IMAGE_HEIGHT = 630;
export const SOCIAL_IMAGE_TYPE = 'image/jpeg';

export function storyMetadata(item:any,path:string,kind:'article'|'news'):Metadata{
 const title=item?.seoTitle?.trim()||item?.title||'Cricket story';
 const description=(item?.seoDescription?.trim()||item?.description||item?.summary||'Cricket news and analysis from The Cricket Lens').replace(/<[^>]*>/g,' ').slice(0,180);
 const ogTitle=item?.ogTitle?.trim()||title;
 const ogDescription=item?.ogDescription?.trim()||description;
 const image=storyImageUrl(item?.socialImage||item?.imageUrl);
 const url=absoluteUrl(path);
 const mediaImage=image&&new URL(image);
 const localUpload=mediaImage&&mediaImage.origin===new URL(SITE_URL).origin&&/^\/api\/media\/[0-9a-f-]+\/$/i.test(mediaImage.pathname);
 if(localUpload&&mediaImage){
  mediaImage.pathname+='social/';
  mediaImage.search='';
  mediaImage.hash='';
 }
 const images=image?[{url:localUpload&&mediaImage?mediaImage.toString():image,alt:item?.imageAlt||title}]:[];
 const openGraphImages=images.map(photo=>({
  ...photo,
  secureUrl:photo.url.startsWith('https://')?photo.url:undefined,
  ...(localUpload?{width:SOCIAL_IMAGE_WIDTH,height:SOCIAL_IMAGE_HEIGHT,type:SOCIAL_IMAGE_TYPE}:{}),
 }));
 return {title,description,keywords:seoKeywords(item),alternates:{canonical:url},openGraph:{type:'article',url,siteName:'The Cricket Lens',title:ogTitle,description:ogDescription,images:openGraphImages,publishedTime:item?.publishedAt||undefined,modifiedTime:item?.updatedAt||undefined,authors:[item?.author||'The Cricket Lens']},twitter:{card:images.length?'summary_large_image':'summary',title:ogTitle,description:ogDescription,images},robots:item?.label?{index:false,follow:false}:undefined};
}
export function storyJsonLd(item:any,path:string,kind:'article'|'news'){
 const image=storyImageUrl(item?.socialImage||item?.imageUrl);
 return {'@context':'https://schema.org','@type':kind==='news'?'NewsArticle':'Article',headline:item.title,description:item.seoDescription||item.description||item.summary||'',mainEntityOfPage:absoluteUrl(path),datePublished:item.publishedAt||undefined,dateModified:item.updatedAt||item.publishedAt||undefined,author:{'@type':'Person',name:item.author||'The Cricket Lens'},publisher:{'@type':'Organization',name:'The Cricket Lens',url:SITE_URL},...(image?{image:[image]}:{})};
}
