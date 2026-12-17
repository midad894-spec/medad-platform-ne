import Link from "next/link";
import {notFound} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {ArrowRight,BookOpen,CalendarDays,CheckCircle2,GraduationCap,Layers3,PlayCircle,ClipboardCheck,Clock3} from "lucide-react";
import EnrollButton from "./enroll-button";
import CourseLearningContent from "./course-learning-content";

export default async function CourseDetails({params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 const supabase=await createClient();
 const [{data:course},{data:{user}}]=await Promise.all([
  supabase.from("courses").select("id,title,description,level,category,duration_label,program_type,enrollment_open,cover_url,starts_at,ends_at").eq("id",id).eq("published",true).maybeSingle(),
  supabase.auth.getUser()
 ]);
 if(!course)notFound();
 const [{data:modules},{data:lessonRows},{data:profile},{data:quizRows}]=await Promise.all([
  supabase.from("course_modules").select("id,title,sort_order").eq("course_id",id).order("sort_order"),
  supabase.rpc("get_course_lesson_outline",{p_course_id:id}),
  user?supabase.from("profiles").select("role").eq("id",user.id).maybeSingle():Promise.resolve({data:null}),
  supabase.from("quizzes").select("id,title,available_from,available_until").eq("course_id",id).eq("published",true).order("title")
 ]);
 const [{data:enrollment},{data:progressRows}]=user?await Promise.all([
  supabase.from("enrollments").select("id,status").eq("user_id",user.id).eq("course_id",id).in("status",["active","completed"]).maybeSingle(),
  supabase.from("lesson_progress").select("lesson_id").eq("student_id",user.id)
 ]):[{data:null},{data:null}];
 const lessons=(lessonRows||[]) as any[];
 const completedIds=(progressRows||[]).map((row:any)=>row.lesson_id).filter((lessonId:string)=>lessons.some(lesson=>lesson.id===lessonId));
 const canAccessAll=!!enrollment||profile?.role==="admin";
 const now=Date.now();const startsAt=course.starts_at?new Date(course.starts_at).getTime():null;const endsAt=course.ends_at?new Date(course.ends_at).getTime():null;const beforeCourseOpen=startsAt!==null&&now<startsAt;const afterCourseClose=endsAt!==null&&now>endsAt;const courseAccessible=!beforeCourseOpen&&!afterCourseClose;
 const availableQuizzes=(quizRows||[]).filter((q:any)=>(!q.available_from||new Date(q.available_from).getTime()<=now)&&(!q.available_until||new Date(q.available_until).getTime()>=now));
 const dateText=(value:string)=>new Intl.DateTimeFormat("ar-QA",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Qatar"}).format(new Date(value));
 const percent=lessons.length?Math.round(completedIds.length/lessons.length*100):0;
 return <main dir="rtl" className="min-h-screen bg-[#f6f5ef] text-[#173d32]">
  <header className="sticky top-0 z-30 border-b border-[#e8e5dc] bg-white/95 backdrop-blur"><div className="container flex h-[68px] items-center justify-between"><Link href="/" className="flex items-center gap-2 text-xl font-extrabold text-[#123d2c]"><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#eaf0e8]"><BookOpen size={19}/></span>مِداد</Link><Link href="/dashboard" className="rounded-full border border-[#e4e7dd] px-4 py-2 text-xs font-bold text-[#41694a]">مساحة الطالب</Link></div></header>
  <div className="container max-w-6xl py-6 sm:py-9">
   <Link href="/courses" className="inline-flex items-center gap-2 text-xs font-bold text-stone-500 transition hover:text-[#174832]"><ArrowRight size={15}/> كل الدورات</Link>
   <section className="relative mt-5 overflow-hidden rounded-[28px] bg-gradient-to-br from-[#123d2c] via-[#174832] to-[#286044] p-6 text-white shadow-[0_18px_45px_rgba(18,61,44,.14)] sm:p-10">
    <div className="pointer-events-none absolute -left-12 -top-16 h-64 w-64 rounded-full border border-[#e8c77f]/20"/><div className="pointer-events-none absolute -left-2 -top-6 h-44 w-44 rounded-full border border-[#e8c77f]/15"/>
    <div className="relative z-10 max-w-3xl"><div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-[#e8c77f]"><span>{course.category||"مسار علمي"}</span><span>•</span><span>{course.level||"جميع المستويات"}</span>{course.duration_label&&<><span>•</span><span>{course.duration_label}</span></>}</div>
     <h1 className="mt-4 text-2xl font-extrabold leading-tight sm:text-4xl">{course.title}</h1><p className="mt-4 max-w-2xl text-sm leading-8 text-white/75">{course.description||"مسار علمي منظم يرافقك في رحلة التعلم خطوةً خطوة."}</p>
     <div className="mt-6 flex flex-wrap items-center gap-3 text-[11px] text-white/75"><span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-2"><Layers3 size={14}/>{modules?.length||0} وحدة تعليمية</span><span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-2"><PlayCircle size={14}/>{lessons.length} محاضرة</span>{course.program_type&&<span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-2"><GraduationCap size={14}/>{course.program_type==="track"?"مسار":course.program_type==="program"?"برنامج":course.program_type==="series"?"سلسلة علمية":"دورة"}</span>}</div>
    </div>
   </section>
   {enrollment&&<section className="mt-5 rounded-2xl border border-[#dfe8dc] bg-white p-5 shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3"><div><span className="text-[10px] font-bold text-[#8b9a87]">تقدّمك في هذه الدورة</span><div className="mt-1 flex items-center gap-2"><b className="text-xl text-[#214632]">{percent}%</b><span className="text-xs text-stone-400">{completedIds.length} من {lessons.length} محاضرة</span></div></div><span className="inline-flex items-center gap-2 rounded-full bg-[#edf3eb] px-3 py-2 text-[10px] font-bold text-[#47734d]"><CheckCircle2 size={14}/>{enrollment.status==="completed"?"دورة مكتملة":"مسجل في الدورة"}</span></div><div className="mt-4 h-2 overflow-hidden rounded-full bg-[#edf0e9]"><div className="h-full rounded-full bg-gradient-to-l from-[#c6a65e] to-[#34704a] transition-all" style={{width:percent+"%"}}/></div></section>}
   {courseAccessible?<CourseLearningContent modules={(modules||[]) as any[]} lessons={lessons} completedIds={completedIds} canAccessAll={canAccessAll} courseId={id}/>:<section className="mt-8 rounded-[24px] border border-[#e7e1d1] bg-[#fffdf7] p-6 text-center"><span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#f4eedf] text-[#92743d]"><Clock3 size={22}/></span><h2 className="mt-3 text-lg font-extrabold">{beforeCourseOpen?"لم يحن موعد فتح الدورة بعد":"انتهت مدة إتاحة الدورة"}</h2><p className="mt-2 text-sm leading-7 text-stone-500">{beforeCourseOpen&&course.starts_at?`تُفتح الدورة في ${dateText(course.starts_at)}`:course.ends_at?`أُغلقت الدورة في ${dateText(course.ends_at)}`:"محتوى الدورة غير متاح حاليًا."}</p></section>}\n   {enrollment&&courseAccessible&&availableQuizzes.length>0&&<section className="mt-6 rounded-[24px] border border-[#e7e1d1] bg-white p-5 shadow-sm sm:p-6"><div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><span className="text-[10px] font-extrabold text-[#98783d]">التقييم والقياس</span><h2 className="mt-1 text-lg font-extrabold text-[#214632]">اختبار الدورة</h2><p className="mt-1 text-xs leading-6 text-stone-500">انتقل إلى الاختبار المرتبط بهذه الدورة وابدأ التقييم.</p></div><ClipboardCheck size={26} className="hidden text-[#98783d] sm:block"/></div><div className="mt-4 grid gap-3">{availableQuizzes.map((quiz:any)=><div key={quiz.id} className="flex flex-col gap-3 rounded-xl bg-[#f7f8f3] p-4 sm:flex-row sm:items-center sm:justify-between"><b className="text-sm">{quiz.title}</b><Link href={"/quizzes/"+quiz.id} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#174832] px-5 py-3 text-xs font-extrabold text-white"><ClipboardCheck size={15}/>عرض الاختبار <ArrowRight size={14}/></Link></div>)}</div></section>}
   {!enrollment&&courseAccessible&&<section className="mt-8 flex flex-col gap-4 rounded-2xl border border-[#e7e1d1] bg-[#fffdf7] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"><div><b className="text-base text-[#214632]">ابدأ رحلتك في هذه الدورة</b><p className="mt-1 text-xs leading-6 text-stone-500">التحق بالدورة لفتح جميع المحاضرات ومتابعة إنجازك.</p></div><EnrollButton courseId={course.id} isOpen={course.enrollment_open!==false}/></section>}
   {enrollment?.status==="completed"&&<div className="mt-6 flex items-center gap-2 rounded-xl bg-[#edf3eb] p-4 text-xs font-bold text-[#47734d]"><CheckCircle2 size={17}/> أتممت هذه الدورة، ويمكنك العودة إلى المحاضرات للمراجعة.</div>}
   <div className="mt-8 flex items-center justify-center gap-2 text-[10px] text-stone-400"><CalendarDays size={13}/> مِداد · يسري بنور اليقين</div>
  </div>
 </main>;
}
