'use client';
import {useState} from 'react';
import type {LegendStatistics as Stats} from '../../lib/legends/schema';
const items:[keyof Stats,string][]=[
  ['matches','Matches'],['runs','Runs'],['highestScore','Highest score'],['battingAverage','Batting average'],['centuries','Centuries'],['fifties','Fifties'],
  ['wickets','Wickets'],['bowlingAverage','Bowling average'],['bestBowling','Best bowling'],['fiveWicketHauls','Five-wicket hauls'],['catches','Catches'],
];
function format(v:Stats[keyof Stats]){return typeof v==='number'?v.toLocaleString('en-IN',{maximumFractionDigits:2}):v||'—';}
export default function LegendStatistics({statistics}:{statistics:Stats[]}){
  const [formatName,setFormat]=useState(statistics[0]?.format);
  const selected=statistics.find(stat=>stat.format===formatName)??statistics[0];
  if(!selected)return null;
  return <section id="career-statistics" className="legend-section legend-data">
    <div className="legend-section-heading"><p className="legend-kicker">CAREER STATISTICS</p><h2>The numbers behind the story</h2></div>
    <div className="legend-format-tabs" aria-label="Choose cricket format">
      {statistics.map(s=><button type="button" key={s.format} aria-pressed={selected.format===s.format} onClick={()=>setFormat(s.format)}>{s.format}</button>)}
    </div>
    <div className="legend-data-grid">
      {items.filter(([key])=>selected[key]!==null&&selected[key]!=='').map(([key,label])=><div key={key}><span>{label}</span><strong>{format(selected[key])}</strong></div>)}
    </div>
    <p className="legend-source">Career totals · <a href={selected.sourceUrl} target="_blank" rel="noopener noreferrer">Statistical source</a>. Unavailable figures are omitted.</p>
  </section>;
}
