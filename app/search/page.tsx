import type {Metadata} from 'next';
import StorySearch from '../../components/StorySearch';
import {quizzes,quizPath} from '../../lib/quizzes';
import {publicContent} from '../../lib/cms/public';

export const metadata: Metadata = {title: 'Search stories and quizzes', robots: {index: false, follow: true}};

export default async function Page() {
  const {articles, news} = await publicContent('summary');
  const stories = [
    ...articles.filter(article => !article.label).map(article => ({
      title: article.title,
      summary: article.description,
      url: `/articles/${article.slug}/`,
      label: article.category,
      keywords: [article.series,...(article.tags||[])].filter(Boolean).join(' '),
    })),
    ...news.map(item => ({
      title: item.title,
      summary: item.description || item.summary || '',
      url: `/news/${item.slug}/`,
      label: 'Cricket news',
      keywords: [item.series,item.team,...(item.tags||[])].filter(Boolean).join(' '),
    })),
    ...quizzes.map(quiz=>({title:quiz.title,summary:quiz.description,url:quizPath(quiz.slug),label:'Cricket quiz',keywords:[quiz.topic,...quiz.questions.map(q=>q.prompt)].join(' ')})),
    {title:'Daily Cricket Challenge',summary:'A rotating set of ten cricket questions.',url:'/quizzes/daily/',label:'Cricket quiz',keywords:'daily cricket players records world cup'},
  ];

  return <main id="main" className="story-search-page">
    <h1>Search stories and quizzes</h1>
    <StorySearch stories={stories}/>
  </main>;
}
