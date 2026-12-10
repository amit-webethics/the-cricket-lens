import test from 'node:test';
import assert from 'node:assert/strict';
import {parseGettyEmbed} from '../lib/cms/getty-embed';

const code='<div><a href="https://www.gettyimages.com/detail/2295734784">Embed from Getty Images</a><iframe src="//embed.gettyimages.com/embed/2295734784?et=example&amp;tld=com&amp;sig=signed=&amp;caption=true&amp;ver=1" width="594" height="396"></iframe></div>';

test('official embed URL is normalised to HTTPS and signature is preserved',()=>{
 assert.deepEqual(parseGettyEmbed(code),{src:'https://embed.gettyimages.com/embed/2295734784?et=example&tld=com&sig=signed=&caption=true&ver=1',href:'https://www.gettyimages.com/detail/2295734784',width:594,height:396});
});
test('rejects arbitrary frames, mismatched attribution, hidden captions and multiple frames',()=>{
 for(const bad of [code.replace('embed.gettyimages.com','evil.example'),code.replace('embed.gettyimages.com/','embed.gettyimages.com.evil.example/'),code.replace('detail/2295734784','detail/1234'),code.replace('caption=true','caption=false'),code.replace('width="594"','width="0"'),code.replace('sig=signed=','sig='),code+code,code.replace('width="594"','width="594" width="123"'),'<script>alert(1)</script>','']){
  assert.equal(parseGettyEmbed(bad),null,bad);
 }
});
test('pasted arbitrary attributes never become rendered viewer attributes',()=>{
 const parsed=parseGettyEmbed(code.replace('<iframe ','<iframe onload="alert(1)" srcdoc="<script>evil</script>" '));
 // Some malformed HTML is rejected; any accepted result is just the four safe fields.
 if(parsed)assert.deepEqual(Object.keys(parsed).sort(),['height','href','src','width']);
});
