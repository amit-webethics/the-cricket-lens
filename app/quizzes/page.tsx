import type {Metadata} from 'next';
import Link from 'next/link';
import {Trophy,ArrowRight,Award,Globe2} from 'lucide-react';
import {QuizCards} from '../../components/QuizCards';
import {absoluteUrl} from '../../lib/seo';
import {connection} from 'next/server';
export const metadata:Metadata={title:'Free Cricket Quizzes',description:'Play free cricket knowledge quizzes about players, records and World Cups. Compete in a timed daily challenge.',alternates:{canonical:absoluteUrl('/quizzes/')}};
export default async function Page(){await connection();return <main id="main" className="lens-page lens-quiz-hub lens-unified-hub">
 <nav aria-label="Breadcrumb" className="lens-breadcrumb"><Link className="lens-link" href="/">Home</Link><span aria-hidden="true"> / </span><span aria-current="page">Cricket quizzes</span></nav>
 <header className="lens-quiz-banner"><div><h1>Cricket Quizzes</h1><p>Play free. Test your cricket knowledge.</p></div><Link className="lens-quiz-banner-link" href="/quizzes/leaderboard/"><Trophy size={19} aria-hidden="true"/> Overall leaderboard <ArrowRight size={16} aria-hidden="true"/></Link></header>
 <nav className="lens-quiz-recognition-nav" aria-label="Quiz rankings"><Link href="/quizzes/leaderboard/?quiz=champions"><Award size={21} aria-hidden="true"/><span><strong>Daily & weekly champions</strong><small>Earn recognition on the daily challenge</small></span><ArrowRight size={17} aria-hidden="true"/></Link><Link href="/quizzes/leaderboard/?quiz=countries"><Globe2 size={21} aria-hidden="true"/><span><strong>Country leaderboard</strong><small>Represent your country</small></span><ArrowRight size={17} aria-hidden="true"/></Link></nav>
 <section className="lens-section lens-hub-topics" aria-labelledby="quiz-topics-title"><div className="lens-section-heading"><h2 id="quiz-topics-title">Choose a quiz</h2></div><QuizCards includeDaily includeRapid/></section>
 </main>}
