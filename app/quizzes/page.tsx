import type {Metadata} from 'next';
import Link from 'next/link';
import {ArrowRight,CalendarDays,Trophy,ListChecks,ShieldCheck} from 'lucide-react';
import Leaderboard from '../../components/Leaderboard';
import {QuizCards} from '../../components/QuizCards';
import {challengeDate} from '../../lib/quizzes';
import {currentDaily} from '../../lib/quiz-catalog';
import {practiceCategories} from '../../lib/quiz-practice';
import QuickPlaySetup from '../../components/QuickPlaySetup';
import {absoluteUrl} from '../../lib/seo';
import {connection} from 'next/server';
export const metadata:Metadata={title:'Free Cricket Quizzes',description:'Play free cricket knowledge quizzes about players, records and World Cups. Compete in a timed daily challenge.',alternates:{canonical:absoluteUrl('/quizzes/')}};
export default async function Page(){await connection();const date=challengeDate();const daily=(await currentDaily(date))?.quiz;const categories=await practiceCategories();return <main id="main" className="lens-page lens-quiz-hub">
 <nav aria-label="Breadcrumb" className="lens-breadcrumb"><Link className="lens-link" href="/">Home</Link><span aria-hidden="true"> / </span><span aria-current="page">Cricket quizzes</span></nav>
 <header className="lens-quiz-hub-header"><div><span className="lens-quiz-entry-kicker"><Trophy size={18} aria-hidden="true"/> TEST YOUR CRICKET KNOWLEDGE</span><h1>Cricket Quizzes</h1><p className="lens-intro">From legendary players to historic World Cups and record-breaking performances. Play free quizzes, race against the clock and compete on the leaderboard.</p></div><Link className="lens-secondary" href="/quizzes/leaderboard/">View leaderboard <ArrowRight size={16}/></Link></header>
 <div className="lens-quiz-hub-feature">
  <section className="lens-hub-daily" aria-labelledby="hub-daily-title">{daily?<><div className="lens-hub-daily-top"><span><CalendarDays size={20} aria-hidden="true"/> TODAY'S CHALLENGE</span><span>{date} · IST</span></div><div><h2 id="hub-daily-title">Daily Cricket Challenge</h2><p>{daily.description} Test yourself and see how your score compares with other cricket fans.</p><div className="lens-hub-daily-meta"><span>{daily.questions.length} questions</span><span>Timed challenge</span><span>{daily.difficulty} difficulty</span></div></div><Link className="lens-hub-daily-button" href="/quizzes/daily/">Play or resume today's challenge <ArrowRight size={18}/></Link><p className="lens-hub-daily-note">New selection every day at midnight IST.</p></>:<p>Today’s challenge is temporarily unavailable.</p>}</section>
  <section className="lens-hub-ranking" aria-labelledby="hub-ranking-title"><div className="lens-hub-section-heading"><h2 id="hub-ranking-title"><Trophy size={20} aria-hidden="true"/> Leaderboard</h2><Link className="lens-link" href="/quizzes/leaderboard/">View all <ArrowRight size={15}/></Link></div><Leaderboard compact/></section>
 </div>
 <QuickPlaySetup categories={categories}/>
 <section className="lens-section lens-hub-topics" aria-labelledby="quiz-topics-title"><div className="lens-section-heading"><h2 id="quiz-topics-title">Explore cricket quizzes</h2><span className="lens-kicker">Choose your topic</span></div><QuizCards includeDaily={false}/></section>
 <section className="lens-hub-info" aria-label="About playing quizzes"><div><ListChecks size={24} aria-hidden="true"/><h2>Rapid-fire cricket</h2><p>Each quiz has multiple-choice questions and a countdown. Select an answer to continue immediately.</p></div><div><ShieldCheck size={24} aria-hidden="true"/><h2>Free to play</h2><p>Enter your display name and email to compete. Your email stays private, and no password or entry fee is required.</p></div><div><Trophy size={24} aria-hidden="true"/><h2>Compare your score</h2><p>See daily and topic rankings on the <Link className="lens-link" href="/quizzes/leaderboard/">leaderboard</Link>, or explore <Link className="lens-link" href="/records/">international records</Link> and <Link className="lens-link" href="/articles/">cricket analysis</Link>.</p></div></section>
 </main>}
