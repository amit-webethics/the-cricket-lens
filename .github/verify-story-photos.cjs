const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {chromium} = require(join(process.env.RUNNER_TEMP, 'photo-check/node_modules/playwright-core'));

const css = readFileSync('app/globals.css', 'utf8');
function photo(width, height) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="navy"/></svg>`;
  return `<img class="article-cover" src="data:image/svg+xml,${encodeURIComponent(svg)}" alt="Test photo">`;
}

(async () => {
  const browser = await chromium.launch({channel:'chrome', args:['--no-sandbox']});
  try {
    const page = await browser.newPage();
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({width,height:900});
      for (const theme of ['light','dark']) {
        await page.setContent(`<style>${css}</style><body data-theme="${theme}"><div class="shell">
          <div class="publication-grid"><div class="latest-column"><div class="article-feed">
            <article class="feed-card lead-card"><a class="card-art" id="home">${photo(1500,1000)}</a></article>
            <article class="feed-card"><a class="card-art" id="fallback"><div class="art"></div></a></article>
          </div></div></div>
          <main class="article-page"><figure class="article-image" id="article">${photo(1500,1000)}<figcaption>Photo credit</figcaption></figure>
            <div class="article-body"><figure class="article-image article-section-image" id="inline">${photo(2400,600)}</figure></div></main>
          <main class="article-page news-detail-page"><figure class="article-image" id="news">${photo(800,1400)}<figcaption>Photo credit</figcaption></figure></main>
          </div></body>`);
        await page.locator('img').evaluateAll(images => Promise.all(images.map(image => image.decode())));
        for (const id of ['home','article','inline','news']) {
          const actual = await page.locator('#'+id).evaluate(figure => {
            const image = figure.querySelector('img');
            const caption = figure.querySelector('figcaption');
            const bounds = image.getBoundingClientRect();
            const parent = figure.getBoundingClientRect();
            return {width:bounds.width, height:bounds.height,
              ratio:image.naturalWidth / image.naturalHeight,
              centered:Math.abs(bounds.x - parent.x - (parent.width-bounds.width)/2) < 1,
              parentWidth:parent.width, parentHeight:parent.height,
              background:getComputedStyle(figure).backgroundColor,
              caption:caption ? getComputedStyle(caption).backgroundColor : null};
          });
          const label = [width,theme,id].join(' ');
          assert.ok(Math.abs(actual.height - actual.width/actual.ratio) < 1,label);
          assert.ok(actual.width <= actual.parentWidth+1,label);
          assert.ok(actual.centered,label);
          assert.equal(actual.background,'rgba(0, 0, 0, 0)',label);
          if (id==='home') assert.ok(Math.abs(actual.parentHeight-actual.height)<1,label);
          else assert.ok(actual.height<=620,label);
          if (actual.caption) assert.equal(actual.caption,'rgba(0, 0, 0, 0)',label);
        }
        assert.ok((await page.locator('#fallback').boundingBox()).height>=185);
      }
    }
    console.log('Homepage, article cover, inline article photo and news cover passed at 390, 768 and 1440 pixels in both themes.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode=1; });
