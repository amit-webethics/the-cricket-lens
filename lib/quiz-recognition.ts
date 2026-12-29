import {quizWeek} from './quiz-week';

export type ChampionRow={
 kind:'daily'|'weekly'; period_start:string; period_end:string;
 display_name:string; score:number; total:number; elapsed_ms:number|null;
};
export type CountryPlayer={rank:number;display_name:string;score:number;total:number;quizzes_played:number};
export type CountryRanking={rank:number;country_code:string;players:number;score:number;total:number;rows:CountryPlayer[]};
export function recognitionWindow(day:string){
 const week=quizWeek(day);
 const from=new Date(week.start+'T00:00:00Z');
 from.setUTCDate(from.getUTCDate()-56);
 return {day,weekStart:week.start,from:from.toISOString().slice(0,10)};
}
// Only completed, explicitly public results. Award ended periods, never a provisional leader.
// Rank by the same rules used on the individual daily and weekly boards.
// Keep a recent archive of the last seven awarded days and four awarded weeks.
export const CHAMPIONS_SQL=`
WITH eligible AS (
 SELECT id,email,display_name,period,score,elapsed_ms,completed_at,
 jsonb_array_length(questions)::int AS total
 FROM quiz_attempts
 WHERE quiz_slug='daily' AND period >= $3 AND period < $1
 AND period ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
 AND completed_at IS NOT NULL AND score IS NOT NULL AND hidden=false
 AND email NOT LIKE '%@quiz-guest.invalid'
), daily AS (
 SELECT 'daily'::text AS kind,period AS period_start,period AS period_end,display_name,score,total,elapsed_ms,
 row_number() OVER(PARTITION BY period ORDER BY score DESC,elapsed_ms ASC NULLS LAST,completed_at,id) AS place
 FROM eligible WHERE score>0
), weekly_totals AS (
 SELECT date_trunc('week',period::date)::date AS week_start,email,
 (array_agg(display_name ORDER BY completed_at DESC,id DESC))[1] AS display_name,
 sum(score)::int AS score,sum(total)::int AS total,
 CASE WHEN count(elapsed_ms)=count(*) THEN sum(elapsed_ms)::int ELSE NULL END AS elapsed_ms,
 max(completed_at) AS last_play
 FROM eligible WHERE period < $2
 GROUP BY 1,email HAVING sum(score)>0
), weekly AS (
 SELECT 'weekly'::text AS kind,week_start::text AS period_start,(week_start+6)::text AS period_end,
 display_name,score,total,elapsed_ms,
 row_number() OVER(PARTITION BY week_start ORDER BY score DESC,elapsed_ms ASC NULLS LAST,last_play,email) AS place
 FROM weekly_totals
)
SELECT kind,period_start,period_end,display_name,score,total,elapsed_ms FROM (
 (SELECT * FROM daily WHERE place=1 ORDER BY period_start DESC LIMIT 7)
 UNION ALL
 (SELECT * FROM weekly WHERE place=1 ORDER BY period_start DESC LIMIT 4)
) champions ORDER BY kind,period_start DESC
`;
// Country affiliation is specific to an opted-in result. A player who travels can contribute to
// different country boards; private results, guest identities and hidden attempts never appear.
export const COUNTRY_RANKINGS_SQL=`
WITH players AS (
 SELECT public_country_code AS country_code,email,
 (array_agg(display_name ORDER BY completed_at DESC,id DESC))[1] AS display_name,
 sum(score)::int AS score,sum(jsonb_array_length(questions))::int AS total,
 count(*)::int AS quizzes_played,
 CASE WHEN count(elapsed_ms)=count(*) THEN sum(elapsed_ms)::bigint ELSE NULL END AS elapsed_ms,
 max(completed_at) AS last_play
 FROM quiz_attempts WHERE public_country_code IS NOT NULL
 AND completed_at IS NOT NULL AND score IS NOT NULL AND hidden=false
 AND email NOT LIKE '%@quiz-guest.invalid'
 GROUP BY public_country_code,email
), ranked AS (
 SELECT *,row_number() OVER(PARTITION BY country_code ORDER BY score DESC,elapsed_ms ASC NULLS LAST,last_play,email)::int AS rank
 FROM players
), countries AS (
 SELECT country_code,count(*)::int AS players,sum(score)::int AS score,sum(total)::int AS total,
 jsonb_agg(jsonb_build_object('rank',rank,'display_name',display_name,'score',score,'total',total,'quizzes_played',quizzes_played) ORDER BY rank)
 FILTER(WHERE rank<=10) AS rows
 FROM ranked GROUP BY country_code
)
SELECT row_number() OVER(ORDER BY score DESC,country_code)::int AS rank,country_code,players,score,total,rows
FROM countries ORDER BY score DESC,country_code
`;
