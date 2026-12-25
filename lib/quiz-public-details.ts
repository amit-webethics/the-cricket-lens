import type {Quiz} from './quizzes';

export type PublicQuizDetails={
 quiz:Pick<Quiz,'slug'|'title'|'topic'|'difficulty'|'description'>;
 questionCount:number;
 period:string;
 durationSeconds:number;
};

// Keep prompts, answer keys and attempt data out of the public metadata cache.
export function quizDisplayDetails(item:{quiz:Quiz;period:string;durationSeconds:number}):PublicQuizDetails{
 const {slug,title,topic,difficulty,description,questions}=item.quiz;
 return {quiz:{slug,title,topic,difficulty,description},questionCount:questions.length,period:item.period,durationSeconds:item.durationSeconds};
}
