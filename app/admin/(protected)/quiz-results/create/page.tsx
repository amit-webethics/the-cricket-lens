import QuizCatalogManager from '../../../../../components/admin/QuizCatalogManager';
export default async function Page({searchParams}:{searchParams:Promise<{duplicate?:string}>}){const {duplicate}=await searchParams;return <div className="admin-quiz-page"><QuizCatalogManager editorSlug="new" cloneSlug={duplicate}/></div>;}
