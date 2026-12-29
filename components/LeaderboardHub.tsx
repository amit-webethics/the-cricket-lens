'use client';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {ArrowRight,Trophy,ListChecks,Award,Globe2} from 'lucide-react';
import Leaderboard from './Leaderboard';
import {ChampionRankings,CountryRankings} from './QuizRecognition';
type Topic={slug:string;title:string};
export default function LeaderboardHub({quizzes,initialSlug='overall'}:{quizzes:Topic[];initialSlug?:string}){
 const router=useRouter(),overall=initialSlug==='overall',champions=initialSlug==='champions',countries=initialSlug==='countries';
 const individual=!overall&&!champions&&!countries;
 const active=quizzes.find(q=>q.slug===initialSlug)||quizzes[0];
 const quizUrl=(slug:string)=>'/quizzes/leaderboard/?quiz='+encodeURIComponent(slug);
 return <section className="lens-rank-compact-layout">
  <nav className="lens-rank-tabs lens-recognition-tabs" aria-label="Leaderboard type">
   <Link aria-current={overall?'page':undefined} href="/quizzes/leaderboard/"><Trophy size={18} aria-hidden="true"/> Overall</Link>
   <Link aria-current={individual?'page':undefined} href={quizUrl(active.slug)}><ListChecks size={18} aria-hidden="true"/> By quiz</Link>
   <Link aria-current={champions?'page':undefined} href={quizUrl('champions')}><Award size={18} aria-hidden="true"/> Champions</Link>
   <Link aria-current={countries?'page':undefined} href={quizUrl('countries')}><Globe2 size={18} aria-hidden="true"/> By country</Link>
  </nav>
  {individual&&<div className="lens-quiz-rank-filter"><label htmlFor="choose-quiz">Choose a quiz</label><select id="choose-quiz" value={active.slug} onChange={e=>router.push(quizUrl(e.target.value))}>{quizzes.map(q=><option key={q.slug} value={q.slug}>{q.title}</option>)}</select><Link className="lens-primary" href={'/quizzes/'+(active.slug==='weekly'?'daily':active.slug)+'/'}>Play quiz <ArrowRight size={16}/></Link></div>}
  {champions?<ChampionRankings/>:countries?<CountryRankings/>:<Leaderboard key={initialSlug} slug={initialSlug} expanded title={overall?'Overall Cricket Leaderboard':active.title}/>}
  {!champions&&!countries&&<p className="lens-rank-help">{overall?'Points are the total correct answers across your saved quiz results. One result per quiz, or one daily result each day. Ties use total elapsed time, then completion date. Use the same browser to keep new scores together.':initialSlug==='weekly'?'Total daily points, then fastest cumulative time. The week runs Monday to Sunday IST.':'Highest score first, then fastest time and earliest completion. Daily rankings reset at midnight IST; other quizzes are all-time.'} Rankings are for fun.</p>}
 </section>
}
