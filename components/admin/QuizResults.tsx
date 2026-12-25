'use client';
import QuizCatalogManager,{type QuizTab} from './QuizCatalogManager';
export default function QuizResults({tab='quizzes'}:{tab?:QuizTab}={}){return <div className="admin-quiz-page"><div className="admin-page-heading"><div><h1>Quiz management</h1><p>Manage quizzes, questions and player results.</p></div></div><QuizCatalogManager tab={tab}/></div>;}
