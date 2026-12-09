import type {Metadata} from 'next';
import Link from 'next/link';
import Leaderboard from '../../components/Leaderboard';
import {QuizCards,DailyHighlight} from '../../components/QuizCards';
import {absoluteUrl} from '../../lib/seo';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Free Cricket Quizzes',description:'Play free cricket knowledge quizzes about players, records and World Cups. Learn with answer explanations and a daily challenge.',alternates:{canonical:absoluteUrl('/quizzes/')}};
export default function Page(){return <main id="main" className="lens-page"><Link className="lens-link" href="/">← Home</Link><h1>Cricket Quizzes</h1><p className="lens-intro">Test your knowledge of players, records and unforgettable tournament moments. Every quiz contains ten multiple-choice questions, with explanations and references after each answer. Free to play with no prizes or password required. Enter your name and email to join the leaderboard.</p><DailyHighlight/><QuizCards/><section className="lens-section"><h2>Quiz leaderboard</h2><Leaderboard compact/></section><p className="lens-intro">Looking for more context? Explore <Link className="lens-link" href="/records/">international records</Link> or <Link className="lens-link" href="/articles/">cricket analysis</Link>.</p></main>}
