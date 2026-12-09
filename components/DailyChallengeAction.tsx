'use client';
import Link from 'next/link';
import {useEffect,useState} from 'react';
import {ArrowRight} from 'lucide-react';
import {validSavedAnswers} from '../lib/quiz-session';
export default function DailyChallengeAction({storageKey,correctAnswers,optionCounts}:{storageKey:string;correctAnswers:number[];optionCounts:number[]}){
 const [score,setScore]=useState<number|null>(null);
 useEffect(()=>{function read(){try{const saved:unknown=JSON.parse(localStorage.getItem(storageKey)||'null');setScore(validSavedAnswers(saved,optionCounts)?saved.reduce((n,a,i)=>n+(a===correctAnswers[i]?1:0),0):null)}catch{setScore(null)}}read();window.addEventListener('focus',read);window.addEventListener('storage',read);return()=>{window.removeEventListener('focus',read);window.removeEventListener('storage',read)}},[storageKey,correctAnswers,optionCounts]);
 return <div className="lens-daily-action">{score!==null&&<p role="status">Completed today · {score}/{correctAnswers.length} on this browser</p>}<Link className="lens-primary" href="/quizzes/daily/">{score!==null?'Review today’s result':'Play today’s challenge'} <ArrowRight size={16}/></Link></div>
}
