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

// Hide or restore only a completed, claimed result. Anonymous attempts remain private.
export const MODERATE_QUIZ_RESULT_SQL="UPDATE quiz_attempts SET hidden=$1 WHERE id=$2::uuid AND completed_at IS NOT NULL AND email NOT LIKE '%@quiz-guest.invalid' RETURNING id";

// Admin-only reviews are fetched on demand for completed sessions. Network metadata is included; identity tokens and emails are never returned.
export const RANKED_ATTEMPT_REVIEW_SQL=`SELECT id::text AS id,quiz_slug,period,
 CASE WHEN email LIKE '%@quiz-guest.invalid' THEN 'Anonymous' ELSE display_name END AS display_name,
 CASE WHEN email LIKE '%@quiz-guest.invalid' THEN 'Private' ELSE 'Public' END AS status,
 CASE WHEN hidden OR email LIKE '%@quiz-guest.invalid' THEN true ELSE false END AS hidden,
 country_code,host(ip_address) AS ip_address,score,jsonb_array_length(questions)::int AS total,elapsed_ms,completed_at,questions,answers
 FROM quiz_attempts WHERE id=$1::uuid AND completed_at IS NOT NULL`;
export const PRACTICE_ATTEMPT_REVIEW_SQL=`SELECT 'practice-'||md5(token_hash) AS id,'rapid-fire (legacy practice)' AS quiz_slug,'practice' AS period,
 'Anonymous' AS display_name,'Private' AS status,true AS hidden,
 country_code,host(ip_address) AS ip_address,(result->>'score')::int AS score,jsonb_array_length(questions)::int AS total,(result->>'elapsedMs')::int AS elapsed_ms,completed_at,questions,result->'answers' AS answers
 FROM quiz_practice_attempts WHERE md5(token_hash)=$1 AND completed_at IS NOT NULL AND result IS NOT NULL`;


// Deletion is restricted to completed attempts that never joined a public leaderboard.
// The eligibility predicate is part of the DELETE itself to prevent a stale admin view
// from deleting a result if the player claims it before the action runs.
export const DELETE_PRIVATE_ATTEMPT_SQL=`DELETE FROM quiz_attempts
 WHERE id=$1::uuid AND completed_at IS NOT NULL AND email LIKE '%@quiz-guest.invalid'
 RETURNING id::text AS id`;
export const DELETE_PRIVATE_PRACTICE_SQL=`DELETE FROM quiz_practice_attempts
 WHERE md5(token_hash)=$1 AND completed_at IS NOT NULL AND result IS NOT NULL
 RETURNING 'practice-'||md5(token_hash) AS id`;
