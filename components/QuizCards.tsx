import Link from 'next/link';
import {ArrowRight,Brain,CalendarDays} from 'lucide-react';
import DailyChallengeAction from './DailyChallengeAction';
import {dailyStorageKey} from '../lib/quiz-session';
import {quizzes,quizPath,challengeDate,dailyQuiz} from '../lib/quizzes';
import type {Quiz} from '../lib/quizzes';
export function QuizCard({quiz}:{quiz:Quiz}){return <article className="lens-quiz-card"><Brain size={24} aria-hidden="true"/><span className="lens-kicker">{quiz.topic} · {quiz.difficulty}</span><h3>{quiz.title}</h3><p>{quiz.description}</p><small>{quiz.questions.length} questions · 3–5 min</small><Link className="lens-link" href={quizPath(quiz.slug)}>Start quiz <ArrowRight size={16}/></Link></article>}
export function QuizCards(){return <div className="lens-quiz-grid">{[dailyQuiz(),...quizzes].map(quiz=><QuizCard key={quiz.slug} quiz={quiz}/>)}</div>}
export function DailyHighlight(){const date=challengeDate();const quiz=dailyQuiz(date);return <section className="lens-daily" aria-labelledby="daily-title"><CalendarDays size={28} aria-hidden="true"/><div><span className="lens-kicker">Today's daily challenge · {date} IST · {quiz.difficulty} · {quiz.questions.length} questions</span><h2 id="daily-title">Ten questions. One daily challenge.</h2><p>Return each day for a rotating selection of cricket questions. Free to play, no account required.</p></div><DailyChallengeAction storageKey={dailyStorageKey(date,quiz.questions.map(q=>q.id))} correctAnswers={quiz.questions.map(q=>q.correct)} optionCounts={quiz.questions.map(q=>q.options.length)}/></section>}
