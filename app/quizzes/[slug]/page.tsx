import type {Metadata} from 'next';
import Link from 'next/link';
import {ArrowRight,Clock,CalendarDays,ListChecks,Trophy,ShieldCheck,BarChart3} from 'lucide-react';
import {notFound} from 'next/navigation';
import QuizPlayer from '../../../components/QuizPlayer';
import {quizzes,dailyQuiz,challengeDate,quizPath,QUIZ_REVIEW_DATE} from '../../../lib/quizzes';
import {absoluteUrl} from '../../../lib/seo';
import {quizDuration} from '../../../lib/quiz-config';
export const dynamic='force-dynamic';
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{const {slug}=await params;const quiz=slug==='daily'?dailyQuiz():quizzes.find(q=>q.slug===slug);if(!quiz)return {title:'Quiz not found',robots:{index:false}};return {title:quiz.title,description:quiz.description,alternates:{canonical:absoluteUrl(quizPath(slug))}}}
export default async function Page({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const date=slug==='daily'?challengeDate():undefined;const quiz=date?dailyQuiz(date):quizzes.find(q=>q.slug===slug);if(!quiz)notFound();const duration=await quizDuration(slug);const breadcrumb={'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Cricket Quizzes',item:absoluteUrl('/quizzes/')},{'@type':'ListItem',position:2,name:quiz.title,item:absoluteUrl(quizPath(slug))}]};return <main id="main" className="lens-page lens-quiz-entry-page">
 <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb).replace(/</g,'\\u003c')}}/>
 <nav aria-label="Breadcrumb" className="lens-breadcrumb"><Link className="lens-link" href="/quizzes/">Cricket quizzes</Link><span aria-hidden="true"> / </span><span aria-current="page">{quiz.title}</span></nav>
 <div className="lens-quiz-entry-grid">
  <div className="lens-quiz-entry-info">
   <div className="lens-quiz-entry-heading">
    <span className="lens-quiz-entry-kicker">{date?<CalendarDays size={17} aria-hidden="true"/>:<Trophy size={17} aria-hidden="true"/>}{date?'Daily challenge':quiz.topic}</span>
    <h1>{quiz.title}</h1>
    <p className="lens-intro">{quiz.description}</p>
    <div className="lens-quiz-facts">
     <div><ListChecks size={21} aria-hidden="true"/><strong>{quiz.questions.length} questions</strong><span>Multiple choice</span></div>
     <div><Clock size={21} aria-hidden="true"/><strong>{duration} seconds</strong><span>Time limit</span></div>
     <div><BarChart3 size={21} aria-hidden="true"/><strong>{quiz.difficulty}</strong><span>Difficulty</span></div>
    </div>
    {date&&<p className="lens-quiz-date"><CalendarDays size={18} aria-hidden="true"/><span><strong>{date} · IST</strong><br/>A fresh selection at midnight India Standard Time.</span></p>}
   </div>
   <section className="lens-quiz-entry-guide" aria-labelledby="quiz-guide-title">
    <h2 id="quiz-guide-title">How to play</h2>
    <ol><li>Enter your display name and email to start.</li><li>Choose an answer to move immediately to the next question. Answers cannot be changed.</li><li>Answer as many questions as you can in {duration} seconds. Your score is submitted automatically.</li></ol>
    <p className="lens-quiz-rule"><ShieldCheck size={19} aria-hidden="true"/><span>One ranked attempt per email {date?'per day':'for this quiz'}. Your name and score are public; your email remains private.</span></p>
    <Link className="lens-link" href="/quizzes/leaderboard/">View the cricket leaderboard <ArrowRight size={16}/></Link>
   </section>
   <div className="lens-quiz-entry-source"><p className="lens-kicker">Prepared by The Cricket Lens · Source check: {QUIZ_REVIEW_DATE}</p><Link className="lens-link" href="/corrections/">Report a factual error</Link></div>
  </div>
  <div className="lens-quiz-entry-player"><QuizPlayer key={date||slug} slug={slug} date={date} durationSeconds={duration}/></div>
 </div>
 </main>}
