import Link from 'next/link';
import {Trophy,ArrowRight} from 'lucide-react';
export default function QuizPromotion(){return <aside className="lens-quiz-promotion" aria-label="Daily cricket quiz"><Trophy size={27} aria-hidden="true"/><div><strong>Think you know cricket?</strong><p>Play today’s free cricket challenge and see how you score. No sign-up.</p></div><Link className="lens-primary" href="/quizzes/daily/">Play now <ArrowRight size={16}/></Link></aside>}
