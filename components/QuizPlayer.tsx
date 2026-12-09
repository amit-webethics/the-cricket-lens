'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {dailyStorageKey,validSavedAnswers} from '../lib/quiz-session';
import {scoreQuiz} from '../lib/quizzes';
import type {Quiz} from '../lib/quizzes';
export default function QuizPlayer({quiz,date}:{quiz:Quiz;date?:string}){
 const [answers,setAnswers]=useState<number[]>([]);
 const [index,setIndex]=useState(0);
 const [selected,setSelected]=useState<number|null>(null);
 const [finished,setFinished]=useState(false);
 const [ready,setReady]=useState(!date);
 const key=date?dailyStorageKey(date,quiz.questions.map(q=>q.id)):'';
 const total=quiz.questions.length;
 useEffect(()=>{if(!key)return;try{const saved:unknown=JSON.parse(localStorage.getItem(key)||'null');if(validSavedAnswers(saved,quiz.questions.map(q=>q.options.length))){setAnswers(saved);setFinished(true)}}catch{}finally{setReady(true)}},[key,total,quiz.questions]);
 const heading=useRef<HTMLHeadingElement>(null);
 const moved=useRef(false);
 useEffect(()=>{if(moved.current){heading.current?.focus();moved.current=false}},[index,finished]);
 const question=quiz.questions[index];
 const answered=answers.length>index;
 function confirm(){if(selected===null||answered||finished)return;setAnswers(current=>current.length===index?[...current,selected]:current)}
 function next(){if(!answered)return;moved.current=true;if(index+1===total){if(key)try{localStorage.setItem(key,JSON.stringify(answers))}catch{}setFinished(true)}else{setIndex(index+1);setSelected(null)}}
 function replay(){moved.current=true;setAnswers([]);setIndex(0);setSelected(null);setFinished(false)}
 if(!ready)return <p role="status">Loading your challenge…</p>;
 if(finished)return <section className="lens-quiz-play"><h2 ref={heading} tabIndex={-1}>Your result: {scoreQuiz(quiz.questions,answers)} / {total}</h2><p>{date?'Daily challenge completed. Your latest completed result is saved on this browser when local storage is available.':'Quiz complete. Review your answers below.'}</p><div className="lens-actions"><button className="lens-primary" onClick={replay}>Play again</button><Link className="lens-secondary" href="/quizzes/">Try another quiz</Link></div><h3>Answer review</h3><ol className="lens-review">{quiz.questions.map((q,i)=><li key={q.id}><strong>{q.prompt}</strong><p>Your answer: {q.options[answers[i]]} — {answers[i]===q.correct?'Correct':'Incorrect'}</p><p>Correct answer: {q.options[q.correct]}. {q.explanation}</p><a className="lens-link" href={q.source} target="_blank" rel="noreferrer">ICC reference</a></li>)}</ol></section>;
 return <section className="lens-quiz-play" aria-labelledby="question-heading">
 <p role="status">Question {index+1} of {total} · Score {scoreQuiz(quiz.questions,answers)}</p>
 <progress value={answers.length} max={total} aria-label="Quiz progress"/>
 <h2 ref={heading} tabIndex={-1} id="question-heading">{question.prompt}</h2>
 <fieldset className="lens-answers" disabled={answered}><legend className="visually-hidden">Choose one answer</legend>{question.options.map((option,i)=><label key={i} className={answered&&i===question.correct?'correct':answered&&i===answers[index]?'incorrect':selected===i?'chosen':''}><input type="radio" name="quiz-answer" checked={selected===i} onChange={()=>setSelected(i)}/><span>{option}</span></label>)}</fieldset>
 {answered?<div className="lens-feedback" role="status"><strong>{answers[index]===question.correct?'Correct!':'Not quite.'} {question.options[question.correct]}</strong><p>{question.explanation}</p><a className="lens-link" href={question.source} target="_blank" rel="noreferrer">Read ICC reference</a></div>:null}
 <button className="lens-primary" onClick={answered?next:confirm} disabled={!answered&&selected===null}>{answered?(index+1===total?'See results':'Next question'):'Check answer'}</button>
 </section>
}
