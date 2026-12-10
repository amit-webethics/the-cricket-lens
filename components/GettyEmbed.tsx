import {parseGettyEmbed} from '../lib/cms/getty-embed';

export default function GettyEmbed({code,title='Getty Images photograph',compact=false,eager=false}:{code?:string;title?:string;compact?:boolean;eager?:boolean}){
 const embed=parseGettyEmbed(code);
 if(!embed)return null;
 return <div className="getty embed image" style={{backgroundColor:'#fff',color:'#666',fontFamily:'Roboto, sans-serif',fontSize:11,width:'100%',maxWidth:embed.width,margin:compact?'0 auto':'0 auto 1.5rem',display:'block'}}>
  <div style={{padding:0,margin:0,textAlign:'left'}}><a href={embed.href} target="_blank" rel="noopener noreferrer" style={{color:'#666',textDecoration:'none',fontWeight:'normal',border:'none',display:'inline-block'}}>Embed from Getty Images</a></div>
  <div style={{overflow:'hidden',position:'relative',height:0,paddingTop:((embed.height/embed.width)*100)+'%',width:'100%'}}>
   <iframe loading={eager?'eager':'lazy'} src={embed.src} title={title} scrolling="no" frameBorder="0" width={embed.width} height={embed.height} style={{display:'inline-block',position:'absolute',top:0,left:0,width:'100%',height:'100%',margin:0}}/>
  </div>
 </div>;
}
