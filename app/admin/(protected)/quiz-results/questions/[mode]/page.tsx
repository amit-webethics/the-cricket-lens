import {notFound} from 'next/navigation';
import QuestionBankEditor from '../../../../../../components/admin/QuestionBankEditor';
export default async function Page({params,searchParams}:{params:Promise<{mode:string}>;searchParams:Promise<{id?:string}>}){const {mode}=await params;const {id}=await searchParams;if(mode!=='create'&&mode!=='edit'&&mode!=='import')notFound();if(mode==='edit'&&(!id||typeof id!=='string'))notFound();return <div className="admin-quiz-page"><QuestionBankEditor key={mode+':'+(id||'')} mode={mode} id={id}/></div>}
