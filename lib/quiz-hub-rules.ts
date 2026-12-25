import {createHash} from 'node:crypto';
export const RAPID_FIRE={slug:'quick-play',title:'Rapid Fire Cricket Quiz',topic:'Mixed cricket',difficulty:'Mixed',description:'Ten mixed cricket questions. Beat the clock in 100 seconds.',count:10,durationSeconds:100} as const;
export function rankPath(slug='overall'){return '/quizzes/leaderboard/'+(slug==='overall'?'':'?quiz='+encodeURIComponent(slug))}
export function playerIdentity(playerId:string){if(!/^[a-f0-9]{64}$/.test(playerId))throw new Error('Invalid player identifier');return createHash('sha256').update(playerId).digest('hex')+'@quiz-player.invalid'}
export function normalizedTitle(title:string){return title.trim().replace(/\s+/g,' ').toLowerCase()}
export function questionSetKey(questions:readonly {id:string}[]){return questions.map(q=>q.id).sort().join('\u0000')}
export function uniqueQuizCards<T extends {slug:string;title:string;questions:readonly {id:string}[]}>(quizzes:readonly T[]):T[]{
 const slugs=new Set<string>(),titles=new Set<string>(),sets=new Set<string>();
 return quizzes.filter(q=>{const title=normalizedTitle(q.title),key=questionSetKey(q.questions);if(slugs.has(q.slug)||titles.has(title)||(key!==''&&sets.has(key)))return false;slugs.add(q.slug);titles.add(title);if(key)sets.add(key);return true});
}
export function rapidSelection<T extends {id:string}>(bank:readonly T[],existing:readonly (readonly {id:string}[])[]):T[]{
 const sets=new Set(existing.map(questionSetKey));
 if(bank.length<RAPID_FIRE.count)return [];
 for(let seed=0;seed<50;seed++){
  const weight=(id:string)=>createHash('sha256').update('rapid-fire-v1:'+seed+':'+id).digest('hex');
  const selection=[...bank].sort((a,b)=>weight(a.id).localeCompare(weight(b.id))||a.id.localeCompare(b.id)).slice(0,RAPID_FIRE.count);
  if(!sets.has(questionSetKey(selection)))return selection;
 }
 return [];
}
// Static SQL: aggregate only eligible, completed, public results; identity never leaves the database.
export const OVERALL_RANKING_SQL=`
WITH totals AS (
 SELECT email,(array_agg(display_name ORDER BY completed_at DESC,id DESC))[1] AS display_name,
 sum(score)::int AS score,sum(jsonb_array_length(questions))::int AS total,
 count(*)::int AS quizzes_played,
 CASE WHEN count(elapsed_ms)=count(*) THEN sum(elapsed_ms)::bigint ELSE NULL END AS elapsed_ms,
 max(completed_at) AS last_play
 FROM quiz_attempts
 WHERE completed_at IS NOT NULL AND score IS NOT NULL AND hidden=false AND email NOT LIKE '%@quiz-guest.invalid'
 GROUP BY email
)
SELECT display_name,score,total,quizzes_played,
 row_number() OVER (ORDER BY score DESC,elapsed_ms ASC NULLS LAST,last_play,email)::int AS rank
FROM totals ORDER BY score DESC,elapsed_ms ASC NULLS LAST,last_play,email LIMIT 10
`;
