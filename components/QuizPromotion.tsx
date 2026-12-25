import Link from 'next/link';
import {Trophy,ArrowRight} from 'lucide-react';

export default function QuizPromotion(){
 return <div className="lens-article-quiz-cta" role="complementary" aria-label="Daily cricket challenge">
  <span className="lens-article-quiz-icon"><Trophy size={25} aria-hidden="true"/></span>
  <div className="lens-article-quiz-copy">
   <span className="lens-article-quiz-label">Daily cricket challenge</span>
   <strong>Think you know cricket?</strong>
   <p>Test your knowledge. Free to play, no sign-up.</p>
  </div>
  <Link className="lens-primary lens-article-quiz-button" href="/quizzes/daily/">Play today’s quiz <ArrowRight size={17} aria-hidden="true"/></Link>
 </div>
}
