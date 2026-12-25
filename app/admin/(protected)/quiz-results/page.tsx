import QuizResults from '../../../../components/admin/QuizResults';
import type {QuizTab} from '../../../../components/admin/QuizCatalogManager';
export default async function Page({searchParams}:{searchParams:Promise<{tab?:string}>}){const {tab}=await searchParams;const valid:QuizTab=tab==='bank'||tab==='daily'||tab==='leaderboard'||tab==='completed'?tab:'quizzes';return <QuizResults tab={valid}/>}
