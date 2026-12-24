import QuizCatalogManager from '../../../../../../components/admin/QuizCatalogManager';
export default async function Page({params}:{params:Promise<{slug:string}>}){const {slug}=await params;return <div className="admin-quiz-page"><QuizCatalogManager editorSlug={slug}/></div>;}
