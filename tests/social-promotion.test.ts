import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FACEBOOK_PAGE_COMPOSER, promotionCaption, promotionChannel, promotionPath, promotionUrl, trackedPromotionUrl, type PromotionItem} from '../lib/social-promotion';

const base: PromotionItem = {id:'1', title:'Cricket story', slug:'cricket-story', description:'A closer look at the game.', cover:''};

test('Facebook destination is the verified Page-specific composer', () => {
  const url = new URL(FACEBOOK_PAGE_COMPOSER);
  assert.equal(url.origin, 'https://business.facebook.com');
  assert.equal(url.pathname, '/latest/composer/');
  assert.equal(url.searchParams.get('asset_id'), '1491539947382435');
  assert.equal(promotionChannel('facebook'), 'facebook');
  assert.equal(promotionChannel('invalid'), 'instagram');
});

test('published articles, news and quizzes use their correct routes and attribution', () => {
  for (const [kind, section, campaign] of [['article','articles','cricket_articles'],['news','news','cricket_news'],['quiz','quizzes','cricket_quizzes']] as const) {
    const item = {...base, kind};
    assert.equal(promotionPath(item), '/' + section + '/cricket-story/');
    const url = new URL(promotionUrl(item,'facebook'));
    assert.equal(url.pathname, promotionPath(item));
    assert.equal(url.searchParams.get('utm_source'), 'facebook');
    assert.equal(url.searchParams.get('utm_medium'), 'social');
    assert.equal(url.searchParams.get('utm_campaign'), campaign);
    assert.ok(promotionCaption(item,'facebook').includes(url.toString()));
  }
});

test('long descriptions retain the tracked destination and fit the caption limit', () => {
  const item = {...base, description:'Long description '.repeat(500)};
  const caption = promotionCaption(item,'instagram');
  assert.ok(caption.length <= 2200);
  assert.ok(caption.includes(promotionUrl(item,'instagram')));
  assert.ok(caption.includes('#TheCricketLens'));
});

test('manual teaser links preserve daily quiz attribution', () => {
  const url = new URL(trackedPromotionUrl('/quizzes/daily/', 'facebook', 'daily_quiz'));
  assert.equal(url.pathname, '/quizzes/daily/');
  assert.equal(url.searchParams.get('utm_source'), 'facebook');
  assert.equal(url.searchParams.get('utm_campaign'), 'daily_quiz');
});
