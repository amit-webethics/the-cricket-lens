import {test} from 'node:test';
import assert from 'node:assert/strict';
import {nextQuizStreak} from '../lib/quiz-growth-streak';
import {shareQuizUrl} from '../lib/quiz-analytics';
import {requestSchema} from '../lib/quiz-attempts';
test('daily streak counts distinct consecutive IST challenge dates',()=>{let s=nextQuizStreak(null,'2026-12-24');assert.equal(s.count,1);assert.equal(nextQuizStreak(s,'2026-12-24').count,1);s=nextQuizStreak(s,'2026-12-25');assert.equal(s.count,2);assert.equal(nextQuizStreak(s,'2026-12-27').count,1)});
test('social link preserves practice settings and adds attribution',()=>{const url=new URL(shareQuizUrl('/quizzes/quick-play/?category=IPL&count=10'));assert.equal(url.searchParams.get('category'),'IPL');assert.equal(url.searchParams.get('utm_campaign'),'cricket_quizzes');assert.equal(url.hostname,'thecriclens.com')});
test('guest can start without identity, join requires consent and a valid non-placeholder email',()=>{const token='a'.repeat(64);assert.equal(requestSchema.safeParse({action:'guest-start',slug:'daily'}).success,true);assert.equal(requestSchema.safeParse({action:'claim',token,name:'Amit',email:'player@example.com',consent:true}).success,true);assert.equal(requestSchema.safeParse({action:'claim',token,name:'Amit',email:'a@quiz-guest.invalid',consent:true}).success,false);assert.equal(requestSchema.safeParse({action:'claim',token,name:'Amit',email:'player@example.com',consent:false}).success,false)});
