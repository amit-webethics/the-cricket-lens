import type {Metadata} from 'next';
import Link from 'next/link';
import {ArrowRight} from 'lucide-react';
import LeaderboardHub from '../../../components/LeaderboardHub';
import {publicQuizzes} from '../../../lib/quiz-catalog';
import {RAPID_FIRE} from '../../../lib/quiz-hub-rules';
import {connection} from 'next/server';
import {absoluteUrl} from '../../../lib/seo';
export const metadata:Metadata={title:'Cricket Quiz Leaderboard',description:'See overall cricket quiz points and the top scores for each quiz.',alternates:{canonical:absoluteUrl('/quizzes/leaderboard/')}};
export default async function Page({searchParams}:{searchParams:Promise<{quiz?:string|string[]}>}){
 await connection();const {quiz}=await searchParams;const catalog=await publicQuizzes();
 const topics=[{slug:'daily',title:'Daily Cricket Challenge'},{slug:'weekly',title:'Weekly Cricket Challenge'},{slug:RAPID_FIRE.slug,title:RAPID_FIRE.title},...catalog.map(({slug,title})=>({slug,title}))];
 const initialSlug=typeof quiz==='string'&&(topics.some(q=>q.slug===quiz)||quiz==='champions'||quiz==='countries')?quiz:'overall';
 return <main id="main" className="lens-page lens-quiz-hub lens-rank-page">
  <nav aria-label="Breadcrumb" className="lens-breadcrumb"><Link className="lens-link" href="/">Home</Link><span aria-hidden="true"> / </span><Link className="lens-link" href="/quizzes/">Cricket quizzes</Link><span aria-hidden="true"> / </span><span aria-current="page">Leaderboard</span></nav>
  <header className="lens-quiz-hub-header"><div><h1>Cricket Quiz Leaderboard</h1><p className="lens-intro">Compare your results with other cricket fans.</p></div><Link className="lens-secondary" href="/quizzes/">Explore quizzes <ArrowRight size={16}/></Link></header>
  <LeaderboardHub key={initialSlug} initialSlug={initialSlug} quizzes={topics}/>
 </main>
}
