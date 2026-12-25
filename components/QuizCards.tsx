import Link from 'next/link';
import {ArrowRight,Brain,CalendarDays,Trophy,ChartNoAxesCombined,UserRound,Zap,Clock,ListChecks} from 'lucide-react';
import {quizPath} from '../lib/quizzes';
import {publicQuizzes,publicQuizDetails} from '../lib/quiz-catalog';
import {RAPID_FIRE,rankPath} from '../lib/quiz-hub-rules';
import type {Quiz} from '../lib/quizzes';
type Card=Pick<Quiz,'slug'|'title'|'description'|'topic'|'difficulty'>&{count:number;durationSeconds?:number};
export function QuizCard({quiz}:{quiz:Card}){
 const Icon=quiz.slug==='daily'?CalendarDays:quiz.slug==='quick-play'?Zap:quiz.slug==='player-careers'?UserRound:quiz.slug==='world-cup-history'?Trophy:quiz.slug==='world-cup-2023-records'?ChartNoAxesCombined:Brain;
 return <article className="lens-quiz-card lens-unified-card">
  <div className="lens-quiz-card-top"><span className="lens-quiz-card-icon"><Icon size={22} aria-hidden="true"/></span><span className="lens-quiz-card-topic">{quiz.slug==='daily'?'Daily challenge':quiz.topic}</span></div>
  <h3>{quiz.title}</h3><p>{quiz.description}</p>
  <div className="lens-quiz-card-meta"><span><ListChecks size={15} aria-hidden="true"/>{quiz.count} questions</span>{quiz.durationSeconds&&<span><Clock size={15} aria-hidden="true"/>{quiz.durationSeconds}s</span>}<span>{quiz.difficulty}</span></div>
  <div className="lens-quiz-card-actions"><Link className="lens-primary" href={quizPath(quiz.slug)}>Play quiz <ArrowRight size={15} aria-hidden="true"/></Link><Link className="lens-secondary" aria-label={quiz.title+' leaderboard'} href={rankPath(quiz.slug)}><Trophy size={15} aria-hidden="true"/> Leaderboard</Link></div>
 </article>
}
export async function QuizCards({includeDaily=true,includeRapid=false}:{includeDaily?:boolean;includeRapid?:boolean}={}){
 try{const [quizzes,daily]=await Promise.all([publicQuizzes(),includeDaily?publicQuizDetails('daily'):Promise.resolve(null)]);const cards:Card[]=[...(daily?[{...daily.quiz,count:daily.questionCount,durationSeconds:daily.durationSeconds,description:'A fresh cricket challenge every day.'}]:[]),...(includeRapid?[RAPID_FIRE]:[]),...quizzes.map(q=>({...q,count:q.questions.length}))];return <div className="lens-quiz-grid">{cards.map(quiz=><QuizCard key={quiz.slug} quiz={quiz}/>)}</div>}catch{return <p>Quizzes are temporarily unavailable. <Link href="/quizzes/">Try again</Link></p>}
}
export async function DailyHighlight(){const details=await publicQuizDetails('daily');if(!details)return null;const {quiz,period:date,questionCount}=details;return <section className="lens-daily" aria-labelledby="daily-title"><CalendarDays size={28} aria-hidden="true"/><div><span className="lens-kicker">Today's daily challenge · {date} IST · {quiz.difficulty} · {questionCount} questions</span><h2 id="daily-title">{questionCount} questions. One daily challenge.</h2><p>Return each day for a rotating selection of cricket questions. Free to play without signing up. Join the leaderboard after your score.</p></div><Link className="lens-primary" href="/quizzes/daily/">Play today’s challenge <ArrowRight size={16}/></Link></section>}
