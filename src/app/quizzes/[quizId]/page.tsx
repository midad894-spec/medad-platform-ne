import Link from "next/link";import {redirect,notFound} from "next/navigation";import {createClient} from "@/lib/supabase/server";import QuizClient from "./quiz-client";
export default async function QuizPage({params}:{params:Promise<{quizId:string}>}){
 const {quizId}=await params;const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)redirect("/login");
 const {data:quiz}=await db.from("quizzes").select("id,title,course_id,published,instructions,time_limit_minutes,shuffle_questions,shuffle_options,confirmation_message,show_correct_answers,available_from,available_until").eq("id",quizId).maybeSingle();
 if(!quiz||!quiz.published)notFound();
 const {data:courseWindow}=await db.from("courses").select("starts_at,ends_at").eq("id",quiz.course_id).maybeSingle();
 const courseNow=Date.now();if((courseWindow?.starts_at&&new Date(courseWindow.starts_at).getTime()>courseNow)||(courseWindow?.ends_at&&new Date(courseWindow.ends_at).getTime()<courseNow))notFound();
 const now=Date.now();if(quiz.available_from&&new Date(quiz.available_from).getTime()>now)notFound();if(quiz.available_until&&new Date(quiz.available_until).getTime()<now)notFound();
 const {data:enroll}=await db.from("enrollments").select("id").eq("student_id",user.id).eq("course_id",quiz.course_id).in("status",["active","completed"]).maybeSingle();
 if(!enroll){const {data:p}=await db.from("profiles").select("role").eq("id",user.id).single();if(p?.role!=="admin")redirect("/dashboard");}
 return <main className="container min-h-screen py-8 sm:py-12"><Link href="/dashboard" className="text-sm font-bold text-[#41694a] underline">مساحة الطالب</Link><div className="mt-6"><QuizClient quizId={quiz.id} title={quiz.title} instructions={quiz.instructions} timeLimitMinutes={quiz.time_limit_minutes} shuffleQuestions={quiz.shuffle_questions} shuffleOptions={quiz.shuffle_options} confirmationMessage={quiz.confirmation_message} showScore={quiz.show_correct_answers}/></div></main>;
}
