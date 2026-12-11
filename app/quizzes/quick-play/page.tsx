import type {Metadata} from 'next';
import Link from 'next/link';
import QuickPlayPlayer from '../../../components/QuickPlayPlayer';
import {practiceSettings} from '../../../lib/quiz-practice-rules';
import {absoluteUrl} from '../../../lib/seo';
export const metadata:Metadata={title:'Rapid Fire Cricket Quiz – Quick Play',description:'Play a fast, free cricket trivia round. Pick your topic, difficulty and time per question.',alternates:{canonical:absoluteUrl('/quizzes/quick-play/')}};
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const raw=await searchParams;const parsed=practiceSettings.safeParse({category:raw.category||'Mixed',difficulty:raw.difficulty||'mixed',count:Number(raw.count||10),time:Number(raw.time||20)});
 return <main id="main" className="lens-page lens-quiz-hub"><nav className="lens-breadcrumb"><Link className="lens-link" href="/quizzes/">Cricket quizzes</Link> / Rapid fire</nav><h1>Rapid-fire cricket quiz</h1>{parsed.success?<QuickPlayPlayer settings={parsed.data}/>:<p>Invalid quiz settings. <Link href="/quizzes/">Choose your settings again.</Link></p>}</main>
}
