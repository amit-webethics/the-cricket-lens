const assert = require('node:assert/strict');
const site = 'https://thecriclens.com';
const story = site + '/articles/india-test-report-card-gautam-gambhir/';
const agents = {
  Facebook: 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
  X: 'Twitterbot/1.0',
};
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const get = (url, agent, extra={}) => fetch(url, {
  ...extra, headers: {'User-Agent': agent, 'Cache-Control':'no-cache'}, signal: AbortSignal.timeout(12000),
});
function tag(html, name) {
  const head = html.match(/<head(?:\s[^>]*)?>[\s\S]*?<\/head>/i)?.[0] || '';
  const match = [...head.matchAll(/<meta\s+[^>]*>/gi)].find(([element]) =>
    element.includes('property="'+name+'"') || element.includes('name="'+name+'"'));
  return match?.[0]?.match(/content="([^"]+)"/)?.[1]?.replaceAll('&amp;', '&');
}
async function verify() {
  for (const [platform, agent] of Object.entries(agents)) {
    const robotsResponse = await get(site+'/robots.txt', agent);
    assert.equal(robotsResponse.status, 200);
    const robots = await robotsResponse.text();
    assert.match(robots, /^Allow:\s*\/api\/media\/\s*$/m);
    assert.match(robots, /^Disallow:\s*\/admin\/\s*$/m);
    const response = await get(story, agent);
    assert.equal(response.status, 200);
    const html = await response.text();
    const name = platform === 'Facebook' ? 'og:image' : 'twitter:image';
    const image = tag(html,name);
    assert.ok(image, platform + ' could not find ' + name + ' in the HTML head');
    assert.equal(tag(html,'og:image:secure_url'),tag(html,'og:image'));
    assert.equal(tag(html,'twitter:card'),'summary_large_image');
    assert.equal(tag(html,'og:image:width'),'1200');
    assert.equal(tag(html,'og:image:height'),'630');
    assert.equal(tag(html,'og:image:type'),'image/jpeg');
    const url = new URL(image);
    assert.match(url.pathname,/\/social\/$/);
    assert.equal(url.protocol,'https:');
    if(url.origin===site && url.pathname.startsWith('/api/media/'))assert.ok(url.pathname.endsWith('/'));
    const picture = await get(image,agent,{redirect:'error'});
    assert.equal(picture.status,200);
    const type = picture.headers.get('content-type');
    assert.equal(type,'image/jpeg');
    const bytes = (await picture.arrayBuffer()).byteLength;
    assert.ok(bytes>0 && bytes<5*1024*1024);
    console.log(platform+' crawler received '+type+' ('+bytes+' bytes) from the URL in '+name);
  }
}
(async () => {
  for(let attempt=0;attempt<35;attempt++) {
    try {await verify(); return;}
    catch(error) {
      console.log('Attempt '+(attempt+1)+': '+error.message);
      if(attempt===34) throw error;
      await wait(12000);
    }
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
