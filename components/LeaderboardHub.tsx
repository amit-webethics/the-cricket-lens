'use client';
import {useState} from 'react';
import Leaderboard from './Leaderboard';
export default function LeaderboardHub({quizzes}:{quizzes:{slug:string;title:string}[]}){const [slug,setSlug]=useState('daily');return <><label className="lens-rank-select">Choose leaderboard<select value={slug} onChange={e=>setSlug(e.target.value)}><option value="daily">Daily Cricket Challenge</option>{quizzes.map(q=><option key={q.slug} value={q.slug}>{q.title}</option>)}</select></label><Leaderboard slug={slug}/></>}
