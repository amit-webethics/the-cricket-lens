import {test} from 'node:test';
import assert from 'node:assert/strict';
import {articleSlides,selectHomepageSlides} from '../lib/cms/homepage-slides';
import type {PublicArticle} from '../lib/cms/public';
const article=(i:number,overrides:Partial<PublicArticle>={}):PublicArticle=>({id:String(i),slug:'article-'+i,title:'Article '+i,description:'Summary',category:'Player Analysis',minutes:4,art:'stadium',sections:[],publishedAt:'2026-12-0'+i+'T00:00:00Z',...overrides});
test('automatic slides are the five most recently published articles and never draft samples',()=>{const candidates=articleSlides([1,2,3,4,5,6].map(i=>article(i)).concat(article(7,{label:'Draft'})));assert.deepEqual(selectHomepageSlides(candidates).slides.map(s=>s.id),['6','5','4','3','2']);assert.equal(candidates[0].url,'/articles/article-6/');assert.equal(candidates[0].description,'Summary')});
test('manual order is retained; old external IDs fall back to latest articles',()=>{const candidates=articleSlides([article(1),article(2),article(3)]);assert.deepEqual(selectHomepageSlides(candidates,{mode:'manual',story_ids:['1','3','old-external','1']}).slides.map(s=>s.id),['1','3']);const legacy=selectHomepageSlides(candidates,{mode:'manual',story_ids:['old-external']});assert.equal(legacy.mode,'automatic');assert.deepEqual(legacy.slides.map(s=>s.id),['3','2','1'])});
