import Link from 'next/link';
import {CalendarDays,Clock,ListChecks,BarChart3,Trophy,Zap} from 'lucide-react';
import QuizPlayer from './QuizPlayer';
import type {Playable} from '../lib/quiz-catalog';
import {quizPath} from '../lib/quizzes';
import {absoluteUrl} from '../lib/seo';
export default function QuizEntry({playable}:{playable:Playable}){
 const {quiz,durationSeconds:duration}=playable;const {slug}=quiz;const date=slug==='daily'?playable.period:undefined;
 const Icon=date?CalendarDays:slug==='quick-play'?Zap:Trophy;
 const breadcrumb={'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Cricket Quizzes',item:absoluteUrl('/quizzes/')},{'@type':'ListItem',position:2,name:quiz.title,item:absoluteUrl(quizPath(slug))}]};
 return <main id="main" className="lens-page lens-quiz-entry-page lens-unified-entry">
  <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb).replace(/</g,'\\u003c')}}/>
  <nav aria-label="Breadcrumb" className="lens-breadcrumb"><Link className="lens-link" href="/quizzes/">Cricket quizzes</Link><span aria-hidden="true"> / </span><span aria-current="page">{quiz.title}</span></nav>
  <header className="lens-quiz-entry-heading"><span className="lens-quiz-entry-kicker"><Icon size={17} aria-hidden="true"/>{date?'Daily challenge · '+date+' IST':quiz.topic}</span><h1>{quiz.title}</h1><p className="lens-intro">{quiz.description}</p>
   <div className="lens-unified-facts"><span><ListChecks size={17} aria-hidden="true"/>{quiz.questions.length} questions</span><span><Clock size={17} aria-hidden="true"/>{duration}s</span><span><BarChart3 size={17} aria-hidden="true"/>{quiz.difficulty}</span></div>
  </header>
  <div className="lens-unified-player"><QuizPlayer key={date||slug} slug={slug} date={date} durationSeconds={duration}/></div>
  <p className="lens-quiz-help">Select an answer to continue automatically. One ranked result per player {date?'per day':'for this quiz'}. <Link className="lens-link" href="/corrections/">Report a factual error</Link></p>
 </main>
}
