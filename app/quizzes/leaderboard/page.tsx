import type {Metadata} from 'next';
import Link from 'next/link';
import {ArrowRight,Trophy} from 'lucide-react';
import LeaderboardHub from '../../../components/LeaderboardHub';
import {publicQuizzes} from '../../../lib/quiz-catalog';
import {connection} from 'next/server';
import {absoluteUrl} from '../../../lib/seo';
export const metadata:Metadata={title:'Cricket Quiz Leaderboard',description:'See the highest completed scores in the daily and weekly cricket challenges and topic quizzes.',alternates:{canonical:absoluteUrl('/quizzes/leaderboard/')}};
export default async function Page({searchParams}:{searchParams:Promise<{quiz?:string|string[]}>}){
 await connection();const {quiz}=await searchParams;const quizzes=await publicQuizzes();
 const initialSlug=typeof quiz==='string'&&(quiz==='weekly'||quizzes.some(q=>q.slug===quiz))?quiz:'daily';
 return <main id="main" className="lens-page lens-quiz-hub lens-rank-page">
  <nav aria-label="Breadcrumb" className="lens-breadcrumb"><Link className="lens-link" href="/">Home</Link><span aria-hidden="true"> / </span><Link className="lens-link" href="/quizzes/">Cricket quizzes</Link><span aria-hidden="true"> / </span><span aria-current="page">Leaderboard</span></nav>
  <header className="lens-quiz-hub-header"><div><span className="lens-quiz-entry-kicker"><Trophy size={18} aria-hidden="true"/> CRICKET QUIZ RANKINGS</span><h1>Cricket Quiz Leaderboard</h1><p className="lens-intro">See how your cricket knowledge compares with other fans. Explore the top ten completed scores for each quiz.</p></div><Link className="lens-secondary" href="/quizzes/">Explore quizzes <ArrowRight size={16}/></Link></header>
  <LeaderboardHub key={initialSlug} initialSlug={initialSlug} quizzes={quizzes.map(({slug,title,topic})=>({slug,title,topic}))}/>
 </main>
}
