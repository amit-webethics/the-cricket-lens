export const COMPLETED_QUIZZES_SQL=`WITH completed AS (
 SELECT id::text AS id,quiz_slug,period,
 CASE WHEN email LIKE '%@quiz-guest.invalid' THEN 'Anonymous' ELSE display_name END AS display_name,
 country_code,host(ip_address) AS ip_address,score,jsonb_array_length(questions)::int AS total,elapsed_ms,completed_at,
 CASE WHEN email LIKE '%@quiz-guest.invalid' THEN 'Private' WHEN hidden THEN 'Hidden' ELSE 'Public' END AS visibility
 FROM quiz_attempts WHERE completed_at IS NOT NULL
 UNION ALL
 SELECT 'practice-'||md5(token_hash),'rapid-fire (legacy practice)','practice','Anonymous',
 country_code,host(ip_address),(result->>'score')::int,jsonb_array_length(questions)::int,(result->>'elapsedMs')::int,completed_at,'Private'
 FROM quiz_practice_attempts WHERE completed_at IS NOT NULL AND result IS NOT NULL
)`;
