'use client';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {ArrowRight,Trophy,ListChecks} from 'lucide-react';
import Leaderboard from './Leaderboard';
type Topic={slug:string;title:string};
export default function LeaderboardHub({quizzes,initialSlug='overall'}:{quizzes:Topic[];initialSlug?:string}){
 const router=useRouter(),overall=initialSlug==='overall';
 const active=quizzes.find(q=>q.slug===initialSlug)||quizzes[0];
 const quizUrl=(slug:string)=>'/quizzes/leaderboard/?quiz='+encodeURIComponent(slug);
 return <section className="lens-rank-compact-layout">
  <nav className="lens-rank-tabs" aria-label="Leaderboard type"><Link aria-current={overall?'page':undefined} href="/quizzes/leaderboard/"><Trophy size={18} aria-hidden="true"/> Overall leaderboard</Link><Link aria-current={!overall?'page':undefined} href={quizUrl(active.slug)}><ListChecks size={18} aria-hidden="true"/> Quiz leaderboard</Link></nav>
  {!overall&&<div className="lens-quiz-rank-filter"><label htmlFor="choose-quiz">Choose a quiz</label><select id="choose-quiz" value={active.slug} onChange={e=>router.push(quizUrl(e.target.value))}>{quizzes.map(q=><option key={q.slug} value={q.slug}>{q.title}</option>)}</select><Link className="lens-primary" href={'/quizzes/'+active.slug+'/'}>Play quiz <ArrowRight size={16}/></Link></div>}
  <Leaderboard key={initialSlug} slug={initialSlug} expanded title={overall?'Overall Cricket Leaderboard':active.title}/>
  <p className="lens-rank-help">{overall?'Points are the total correct answers across your saved quiz results. One result per quiz, or one daily result each day. Ties use total elapsed time, then completion date. Use the same browser to keep new scores together.':'Highest score first, then fastest time and earliest completion. Daily rankings reset at midnight IST; other quizzes are all-time.'} Rankings are for fun.</p>
 </section>
}
