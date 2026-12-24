// Original questions derived from completed-year imported cricket records.
export const BANK_CANDIDATES_SQL=`WITH records AS (
 SELECT stats_type,match_type,record_year,headers,rows,
 CASE match_type WHEN 1 THEN 'Test' WHEN 2 THEN 'ODI' WHEN 3 THEN 'T20I' END AS format,
 CASE stats_type WHEN 'mostRuns' THEN 'runs' WHEN 'mostWickets' THEN 'wickets' WHEN 'mostHundreds' THEN 'centuries' WHEN 'mostFifties' THEN 'fifties' WHEN 'mostSixes' THEN 'sixes' END AS metric,
 CASE stats_type WHEN 'mostRuns' THEN 'R' WHEN 'mostWickets' THEN 'W' WHEN 'mostHundreds' THEN '100s' WHEN 'mostFifties' THEN '50s' WHEN 'mostSixes' THEN '6s' END AS metric_header
 FROM cricket_record_datasets WHERE team_id=0 AND opponent_id=0 AND record_year BETWEEN 1900 AND EXTRACT(YEAR FROM CURRENT_DATE)::int-1
 AND match_type IN (1,2,3) AND stats_type IN ('mostRuns','mostWickets','mostHundreds','mostFifties','mostSixes')
), raw AS (
 SELECT stats_type,match_type,record_year,format,metric,btrim(row_data->>0) AS player,row_data->>(h.ordinality::int-1) AS value
 FROM records CROSS JOIN LATERAL jsonb_array_elements_text(headers) WITH ORDINALITY h(label,ordinality)
 CROSS JOIN LATERAL jsonb_array_elements(rows) r(row_data)
 WHERE h.label=metric_header AND headers->>0 IN ('Batter','Bowler')
), clean AS (
 SELECT stats_type,match_type,record_year,format,metric,player,CASE WHEN value~'^[0-9]{1,6}$' THEN value::int END AS value
 FROM raw WHERE player~'^[[:alpha:]][[:alpha:] .''’()-]{2,79}$'
), ranked AS (
 SELECT *,row_number() OVER(PARTITION BY stats_type,match_type,record_year ORDER BY value DESC,player) AS rn
 FROM clean c WHERE value>0 AND NOT EXISTS (SELECT 1 FROM clean d WHERE d.stats_type=c.stats_type AND d.match_type=c.match_type AND d.record_year=c.record_year AND lower(d.player)=lower(c.player) AND d.value IS DISTINCT FROM c.value)
), questions AS (
 SELECT stats_type,match_type,record_year,format,metric,
 'Among these players, who recorded the most '||metric||' in '||format||' cricket in '||record_year||'?' AS prompt,
 array_agg(player ORDER BY md5(player||stats_type||record_year::text||match_type::text)) AS choices,
 (array_agg(player ORDER BY value DESC,player))[1] AS answer,'medium' AS difficulty, 'compare-'||((rn-1)/4)::text AS variant
 FROM ranked WHERE rn<=40 GROUP BY stats_type,match_type,record_year,format,metric,(rn-1)/4
 HAVING count(*)=4 AND count(DISTINCT lower(player))=4 AND max(value)>(array_agg(value ORDER BY value DESC))[2]
 UNION ALL
 SELECT a.stats_type,a.match_type,a.record_year,a.format,a.metric,
 'How many '||a.metric||' did '||a.player||' record in '||a.format||' cricket in '||a.record_year||'?' AS prompt,
 ARRAY(SELECT x::text FROM unnest(array_prepend(a.value,d.vals)) x ORDER BY md5(x::text||a.player||a.metric||a.record_year::text)) AS choices,
 a.value::text AS answer,'hard' AS difficulty,'number-'||a.player AS variant
 FROM ranked a CROSS JOIN LATERAL (
 SELECT array_agg(v) AS vals FROM (SELECT vals.v FROM (SELECT DISTINCT b.value AS v FROM ranked b WHERE b.stats_type=a.stats_type AND b.match_type=a.match_type AND b.record_year=a.record_year AND b.value<>a.value) vals ORDER BY abs(vals.v-a.value),vals.v LIMIT 3) q
 ) d WHERE a.rn<=8 AND cardinality(d.vals)=3
), candidates AS (
 SELECT 'record-'||md5(stats_type||':'||match_type||':'||record_year||':'||variant) AS id,
 CASE WHEN variant LIKE 'compare-%' THEN replace(prompt,'Among these players,','Among '||array_to_string(choices,', ')||',') ELSE prompt END AS prompt,
 to_jsonb(choices) AS options,array_position(choices,answer)-1 AS correct,
 format||' cricket' AS category,difficulty,
 'https://thecriclens.com/records/?statsType='||stats_type||'&matchType='||match_type||'&year='||record_year||'&team=0&opponent=0' AS source
 FROM questions WHERE array_position(choices,answer) IS NOT NULL
), eligible AS (
 SELECT DISTINCT ON (lower(btrim(c.prompt))) c.* FROM candidates c
 WHERE char_length(c.prompt)<=240 AND NOT EXISTS(SELECT 1 FROM quiz_bank b WHERE b.id=c.id OR lower(btrim(b.prompt))=lower(btrim(c.prompt)))
 ORDER BY lower(btrim(c.prompt)),id
)`;
export const BANK_INSERT_SQL=`WITH records AS (
 SELECT stats_type,match_type,record_year,headers,rows,
 CASE match_type WHEN 1 THEN 'Test' WHEN 2 THEN 'ODI' WHEN 3 THEN 'T20I' END AS format,
 CASE stats_type WHEN 'mostRuns' THEN 'runs' WHEN 'mostWickets' THEN 'wickets' WHEN 'mostHundreds' THEN 'centuries' WHEN 'mostFifties' THEN 'fifties' WHEN 'mostSixes' THEN 'sixes' END AS metric,
 CASE stats_type WHEN 'mostRuns' THEN 'R' WHEN 'mostWickets' THEN 'W' WHEN 'mostHundreds' THEN '100s' WHEN 'mostFifties' THEN '50s' WHEN 'mostSixes' THEN '6s' END AS metric_header
 FROM cricket_record_datasets WHERE team_id=0 AND opponent_id=0 AND record_year BETWEEN 1900 AND EXTRACT(YEAR FROM CURRENT_DATE)::int-1
 AND match_type IN (1,2,3) AND stats_type IN ('mostRuns','mostWickets','mostHundreds','mostFifties','mostSixes')
), raw AS (
 SELECT stats_type,match_type,record_year,format,metric,btrim(row_data->>0) AS player,row_data->>(h.ordinality::int-1) AS value
 FROM records CROSS JOIN LATERAL jsonb_array_elements_text(headers) WITH ORDINALITY h(label,ordinality)
 CROSS JOIN LATERAL jsonb_array_elements(rows) r(row_data)
 WHERE h.label=metric_header AND headers->>0 IN ('Batter','Bowler')
), clean AS (
 SELECT stats_type,match_type,record_year,format,metric,player,CASE WHEN value~'^[0-9]{1,6}$' THEN value::int END AS value
 FROM raw WHERE player~'^[[:alpha:]][[:alpha:] .''’()-]{2,79}$'
), ranked AS (
 SELECT *,row_number() OVER(PARTITION BY stats_type,match_type,record_year ORDER BY value DESC,player) AS rn
 FROM clean c WHERE value>0 AND NOT EXISTS (SELECT 1 FROM clean d WHERE d.stats_type=c.stats_type AND d.match_type=c.match_type AND d.record_year=c.record_year AND lower(d.player)=lower(c.player) AND d.value IS DISTINCT FROM c.value)
), questions AS (
 SELECT stats_type,match_type,record_year,format,metric,
 'Among these players, who recorded the most '||metric||' in '||format||' cricket in '||record_year||'?' AS prompt,
 array_agg(player ORDER BY md5(player||stats_type||record_year::text||match_type::text)) AS choices,
 (array_agg(player ORDER BY value DESC,player))[1] AS answer,'medium' AS difficulty, 'compare-'||((rn-1)/4)::text AS variant
 FROM ranked WHERE rn<=40 GROUP BY stats_type,match_type,record_year,format,metric,(rn-1)/4
 HAVING count(*)=4 AND count(DISTINCT lower(player))=4 AND max(value)>(array_agg(value ORDER BY value DESC))[2]
 UNION ALL
 SELECT a.stats_type,a.match_type,a.record_year,a.format,a.metric,
 'How many '||a.metric||' did '||a.player||' record in '||a.format||' cricket in '||a.record_year||'?' AS prompt,
 ARRAY(SELECT x::text FROM unnest(array_prepend(a.value,d.vals)) x ORDER BY md5(x::text||a.player||a.metric||a.record_year::text)) AS choices,
 a.value::text AS answer,'hard' AS difficulty,'number-'||a.player AS variant
 FROM ranked a CROSS JOIN LATERAL (
 SELECT array_agg(v) AS vals FROM (SELECT vals.v FROM (SELECT DISTINCT b.value AS v FROM ranked b WHERE b.stats_type=a.stats_type AND b.match_type=a.match_type AND b.record_year=a.record_year AND b.value<>a.value) vals ORDER BY abs(vals.v-a.value),vals.v LIMIT 3) q
 ) d WHERE a.rn<=8 AND cardinality(d.vals)=3
), candidates AS (
 SELECT 'record-'||md5(stats_type||':'||match_type||':'||record_year||':'||variant) AS id,
 CASE WHEN variant LIKE 'compare-%' THEN replace(prompt,'Among these players,','Among '||array_to_string(choices,', ')||',') ELSE prompt END AS prompt,
 to_jsonb(choices) AS options,array_position(choices,answer)-1 AS correct,
 format||' cricket' AS category,difficulty,
 'https://thecriclens.com/records/?statsType='||stats_type||'&matchType='||match_type||'&year='||record_year||'&team=0&opponent=0' AS source
 FROM questions WHERE array_position(choices,answer) IS NOT NULL
), eligible AS (
 SELECT DISTINCT ON (lower(btrim(c.prompt))) c.* FROM candidates c
 WHERE char_length(c.prompt)<=240 AND NOT EXISTS(SELECT 1 FROM quiz_bank b WHERE b.id=c.id OR lower(btrim(b.prompt))=lower(btrim(c.prompt)))
 ORDER BY lower(btrim(c.prompt)),id
), picked AS ( SELECT id,prompt,options,correct,category,difficulty,source FROM (SELECT *,row_number() OVER(PARTITION BY category,difficulty ORDER BY md5(id)) AS position FROM eligible) pool ORDER BY position,md5(id) LIMIT LEAST($1::int,GREATEST(0,$2::int-(SELECT count(*)::int FROM quiz_bank WHERE active)))) , inserted AS (
 INSERT INTO quiz_bank(id,prompt,options,correct,category,difficulty,source,active)
 SELECT id,prompt,options,correct,category,difficulty,source,true FROM picked ON CONFLICT DO NOTHING RETURNING id
) SELECT count(*)::int AS added FROM inserted`;
