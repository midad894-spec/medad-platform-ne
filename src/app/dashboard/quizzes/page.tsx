import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {ClipboardCheck,BookOpen,ArrowLeft,FileQuestion} from "lucide-react";
export default async function StudentQuizzes(){
 const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)redirect("/login");
 const {data:enrollments}=await db.from("enrollments").select("course_id").eq("student_id",user.id).in("status",["active","completed"]);
 const ids=[...new Set((enrollments||[]).map(x=>x.course_id).filter(Boolean))];
 const [{data:courses},{data:quizzes}]=ids.length?await Promise.all([
  db.from("courses").select("id,title").in("id",ids),
  db.from("quizzes").select("id,title,course_id,description,instructions,pass_percentage,time_limit_minutes,available_from,available_until").in("course_id",ids).eq("published",true).order("title")
 ]):[{data:[]},{data:[]}];
 const now=Date.now();const courseMap=new Map((courses||[]).map(c=>[c.id,c.title]));
 const available=(quizzes||[]).filter(q=>(!q.available_from||new Date(q.available_from).getTime()<=now)&&(!q.available_until||new Date(q.available_until).getTime()>=now));
 return <main dir="rtl" className="min-h-screen bg-[#f7f7f2] pb-16 text-[#173d32]"><header className="border-b border-[#e8e4d8] bg-white"><div className="container flex h-16 items-center justify-between"><Link href="/dashboard" className="text-xl font-extrabold text-[#123d2c]">مِداد</Link><Link href="/dashboard" className="text-sm font-bold text-[#41694a]">مساحة الطالب <ArrowLeft className="mr-1 inline" size={15}/></Link></div></header>
 <div className="container max-w-5xl py-8"><section className="rounded-[28px] bg-[#153e35] px-6 py-8 text-white sm:px-9"><span className="text-xs font-bold text-[#e8c77f]">التقييم والقياس</span><h1 className="mt-3 text-3xl font-extrabold">اختباراتي</h1><p className="mt-3 text-sm leading-7 text-[#d6e3dc]">هنا تجد الاختبارات المنشورة للدورات التي التحقت بها. افتح الاختبار وابدأ الإجابة.</p></section>
 <section className="mt-6 rounded-[28px] bg-white p-5 shadow-sm sm:p-7"><div className="mb-5 flex items-center justify-between"><div><span className="text-xs font-bold text-[#98783d]">الاختبارات المتاحة</span><h2 className="mt-1 text-xl font-extrabold">قائمة الاختبارات ({available.length})</h2></div><span className="grid h-12 w-12 place-items-center rounded-xl bg-[#e8f0ea] text-[#1d6b5c]"><ClipboardCheck size={22}/></span></div>
 {available.length?<div className="space-y-3">{available.map(q=><article key={q.id} className="rounded-2xl border border-[#e2e8e1] bg-[#fffefa] p-4 sm:p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><p className="flex items-center gap-2 text-xs font-bold text-[#98783d]"><BookOpen size={14}/>{courseMap.get(q.course_id)||"دورة"}</p><h3 className="mt-2 text-lg font-extrabold">{q.title}</h3>{q.description&&<p className="mt-1 text-sm leading-6 text-stone-500">{q.description}</p>}<p className="mt-2 text-xs text-stone-500">درجة النجاح: {q.pass_percentage}% · {q.time_limit_minutes?q.time_limit_minutes+" دقيقة":"دون حد زمني"}</p></div><span className="rounded-full bg-[#e8f0ea] px-3 py-1.5 text-xs font-bold text-[#1d6b5c]">متاح</span></div><Link href={"/quizzes/"+q.id} className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-[#1d7464] px-4 py-3 text-sm font-bold text-white">بدء الاختبار <ArrowLeft size={15}/></Link></article>)}</div>:<div className="rounded-2xl border border-dashed border-[#c7d2ca] p-8 text-center text-sm text-[#71837a]"><FileQuestion size={30} className="mx-auto mb-3"/><b>لا توجد اختبارات متاحة حاليًا</b><p className="mt-2">ستظهر هنا اختبارات دوراتك فور نشرها وبدء موعد إتاحتها.</p><Link href="/courses" className="mt-4 inline-flex items-center gap-2 font-bold text-[#1d6b5c]">استكشاف الدورات <ArrowLeft size={14}/></Link></div>}
 </section></div></main>;
}
