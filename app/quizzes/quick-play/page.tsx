import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import QuizEntry from '../../../components/QuizEntry';
import {publicQuizDetails} from '../../../lib/quiz-catalog';
import {RAPID_FIRE} from '../../../lib/quiz-hub-rules';
import {absoluteUrl} from '../../../lib/seo';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Rapid Fire Cricket Quiz',description:`Play ${RAPID_FIRE.count} mixed cricket questions in ${RAPID_FIRE.durationSeconds} seconds and join the cricket leaderboard.`,alternates:{canonical:absoluteUrl('/quizzes/quick-play/')},openGraph:{title:'Rapid Fire Cricket Quiz',description:`${RAPID_FIRE.count} questions. ${RAPID_FIRE.durationSeconds} seconds. Can you beat the clock?`,url:absoluteUrl('/quizzes/quick-play/'),images:[{url:absoluteUrl('/api/quiz-share/quick-play/'),width:1080,height:1350}]},twitter:{card:'summary_large_image',images:[absoluteUrl('/api/quiz-share/quick-play/')]}};
export default async function Page(){const playable=await publicQuizDetails('quick-play');if(!playable)notFound();return <QuizEntry playable={playable}/>}
