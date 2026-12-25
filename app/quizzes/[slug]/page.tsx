import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import QuizEntry from '../../../components/QuizEntry';
import {quizPath} from '../../../lib/quizzes';
import {absoluteUrl} from '../../../lib/seo';
import {publicQuizDetails} from '../../../lib/quiz-catalog';
export const dynamic='force-dynamic';
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{const {slug}=await params;const quiz=(await publicQuizDetails(slug))?.quiz;if(!quiz)return {title:'Quiz not found',robots:{index:false}};const url=absoluteUrl(quizPath(slug));const image=absoluteUrl('/api/quiz-share/'+encodeURIComponent(slug)+'/');return {title:quiz.title,description:quiz.description,alternates:{canonical:url},openGraph:{title:quiz.title,description:quiz.description,url,images:[{url:image,width:1080,height:1350}]},twitter:{card:'summary_large_image',title:quiz.title,description:quiz.description,images:[image]}}}
export default async function Page({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const playable=await publicQuizDetails(slug);if(!playable)notFound();return <QuizEntry playable={playable}/>}
