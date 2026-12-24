import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import QuizEntry from '../../../components/QuizEntry';
import {getPlayableQuiz} from '../../../lib/quiz-catalog';
import {absoluteUrl} from '../../../lib/seo';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Rapid Fire Cricket Quiz',description:'Play ten mixed cricket questions in 40 seconds and join the cricket leaderboard.',alternates:{canonical:absoluteUrl('/quizzes/quick-play/')},openGraph:{title:'Rapid Fire Cricket Quiz',description:'Ten questions. 40 seconds. Can you beat the clock?',url:absoluteUrl('/quizzes/quick-play/'),images:[{url:absoluteUrl('/api/quiz-share/quick-play/'),width:1080,height:1350}]},twitter:{card:'summary_large_image',images:[absoluteUrl('/api/quiz-share/quick-play/')]}};
export default async function Page(){const playable=await getPlayableQuiz('quick-play');if(!playable)notFound();return <QuizEntry playable={playable}/>}
