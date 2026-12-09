import type {Metadata} from 'next';
import Link from 'next/link';
import LeaderboardHub from '../../../components/LeaderboardHub';
import {quizzes} from '../../../lib/quizzes';
import {absoluteUrl} from '../../../lib/seo';
export const metadata:Metadata={title:'Cricket Quiz Leaderboard',description:'See the highest completed scores in the daily cricket challenge and topic quizzes.',alternates:{canonical:absoluteUrl('/quizzes/leaderboard/')}};
export default function Page(){return <main id="main" className="lens-page lens-quiz-page"><Link className="lens-link" href="/quizzes/">← All cricket quizzes</Link><h1>Cricket Quiz Leaderboard</h1><p className="lens-intro">Top ten completed attempts per quiz. Daily rankings reset at midnight IST. Ties are ordered by earliest completion. Email addresses are never displayed. Email ownership is not verified; rankings are informal and for fun.</p><LeaderboardHub quizzes={quizzes.map(({slug,title})=>({slug,title}))}/><div className="lens-actions"><Link className="lens-primary" href="/quizzes/daily/">Play today’s challenge</Link><Link className="lens-secondary" href="/quizzes/">Explore quizzes</Link></div></main>}
