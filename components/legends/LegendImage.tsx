import type {LegendImage as ImageData} from '../../lib/legends/schema';

// Fixed cacheable sizes; lazy-load non-hero images and never inline media bytes.
function mediaVariant(url:string,width:number){
  if(/^\/api\/media\/[0-9a-f-]+\/?$/i.test(url))return url.replace(/\/?$/,'/')+'?width='+width;
  return url;
}
export default function LegendImage({image,hero=false,thumbnail=false}:{image:ImageData;hero?:boolean;thumbnail?:boolean}){
  const local=/^\/api\/media\//.test(image.url);
  const width=thumbnail?480:960;
  return <figure className={'legend-image'+(hero?' legend-hero-image':'')}>
    <img src={mediaVariant(image.url,width)} srcSet={local&&!thumbnail?[480,640,960].map(w=>mediaVariant(image.url,w)+' '+w+'w').join(', '):undefined}
      sizes={local&&!thumbnail?'(max-width: 720px) 100vw, 850px':undefined} alt={image.alt}
      loading={hero?'eager':'lazy'} decoding="async" fetchPriority={hero?'high':'auto'}/>
    {(image.caption||image.credit)&&<figcaption>{image.caption}{image.caption&&image.credit?' · ':''}{image.credit}</figcaption>}
  </figure>;
}
