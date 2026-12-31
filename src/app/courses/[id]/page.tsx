import Link from "next/link";
import {notFound} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {ArrowRight,BookOpen,CalendarDays,CheckCircle2,GraduationCap,Layers3,PlayCircle,Clock3,Award} from "lucide-react";
import EnrollButton from "./enroll-button";
import CourseLearningContent from "./course-learning-content";
import StudentQuizLauncher from "@/components/student-quiz-launcher";
import MonthlyLearningCalendar,{type LearningCalendarItem} from "@/components/monthly-learning-calendar";

export default async function CourseDetails({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{month?:string}>}){
 const [{id},query]=await Promise.all([params,searchParams]);const month=/^\d{4}-\d{2}$/.test(query.month||"")?query.month!:new Date().toISOString().slice(0,7);const [calendarYear,calendarMonth]=month.split("-").map(Number);const monthStart=new Date(Date.UTC(calendarYear,calendarMonth-1,1)-3*60*60*1000);const monthEnd=new Date(Date.UTC(calendarYear,calendarMonth,1)-3*60*60*1000);
 const supabase=await createClient();
 const [{data:course},{data:{user}}]=await Promise.all([
  supabase.from("courses").select("id,title,description,level,category,duration_label,program_type,enrollment_open,cover_url,starts_at,ends_at,registration_closes_at,visibility,show_coming_soon").eq("id",id).eq("published",true).maybeSingle(),
  supabase.auth.getUser()
 ]);
 if(!course)notFound();
 const [{data:modules},{data:lessonRows},{data:profile},{data:quizRows}]=await Promise.all([
  supabase.from("course_modules").select("id,title,sort_order").eq("course_id",id).order("sort_order"),
  supabase.rpc("get_course_lesson_outline",{p_course_id:id}),
  user?supabase.from("profiles").select("role").eq("id",user.id).maybeSingle():Promise.resolve({data:null}),
  supabase.from("quizzes").select("id,title,description,available_from,available_until").eq("course_id",id).eq("published",true).order("title")
 ]);
 const [{data:enrollment},{data:progressRows}]=user?await Promise.all([
  supabase.from("enrollments").select("id,status").or(`user_id.eq.${user.id},student_id.eq.${user.id}`).eq("course_id",id).in("status",["active","completed"]).maybeSingle(),
  supabase.from("lesson_progress").select("lesson_id").eq("student_id",user.id)
 ]):[{data:null},{data:null}];
 const lessons=(lessonRows||[]) as any[];
 const completedIds=(progressRows||[]).map((row:any)=>row.lesson_id).filter((lessonId:string)=>lessons.some(lesson=>lesson.id===lessonId));
 const canAccessAll=!!enrollment||profile?.role==="admin";
 if(user&&enrollment)await supabase.rpc("issue_certificate_if_eligible",{p_course_id:id});
 const {data:certificateRows}=user?await supabase.from("certificates").select("id,issued_at,revoked_at").or(`user_id.eq.${user.id},student_id.eq.${user.id}`).eq("course_id",id).is("revoked_at",null).order("issued_at",{ascending:false}).limit(1):{data:[] as any[]};
 const availableCertificate=(certificateRows||[])[0]||null;

 const now=Date.now();const startsAt=course.starts_at?new Date(course.starts_at).getTime():null;const endsAt=course.ends_at?new Date(course.ends_at).getTime():null;const beforeCourseOpen=startsAt!==null&&now<startsAt;const afterCourseClose=endsAt!==null&&now>endsAt;const courseAccessible=!beforeCourseOpen&&!afterCourseClose;
 if(beforeCourseOpen&&!course.show_coming_soon&&!enrollment&&profile?.role!=="admin")notFound();
 if(beforeCourseOpen&&course.show_coming_soon&&!enrollment&&profile?.role!=="admin")return <main dir="rtl" className="min-h-screen bg-[#f6f5ef] text-[#173d32]"><header className="border-b border-[#e8e5dc] bg-white"><div className="container flex h-[68px] items-center justify-between"><Link href="/" className="text-xl font-extrabold text-[#123d2c]">مِداد</Link><Link href="/courses" className="text-xs font-bold text-[#41694a]">كل الدورات</Link></div></header><section className="container max-w-3xl py-20 text-center"><div className="mx-auto grid h-20 w-20 place-items-center rounded-3xl bg-[#e8eee5] text-[#54725d]"><Clock3 size={34}/></div><span className="mt-6 inline-flex rounded-full border border-[#d8c99e] bg-[#f8f3e6] px-4 py-2 text-xs font-extrabold text-[#80652f]">قريبًا</span><h1 className="mt-5 text-2xl font-extrabold">مسار علمي جديد من مِداد</h1><p className="mt-3 text-sm leading-8 text-stone-500">ستُتاح تفاصيل هذا المسار عند فتح التسجيل.</p>{course.starts_at&&<p className="mt-3 text-xs text-stone-400">موعد الإتاحة: {new Intl.DateTimeFormat("ar-QA",{dateStyle:"medium",timeZone:"Asia/Qatar"}).format(new Date(course.starts_at))}</p>}<Link href="/courses" className="mt-8 inline-flex rounded-xl bg-[#174832] px-6 py-3 text-sm font-bold text-white">العودة إلى الدورات</Link></section></main>;
 const availableQuizzes=(quizRows||[]).filter((q:any)=>(!q.available_from||new Date(q.available_from).getTime()<=now)&&(!q.available_until||new Date(q.available_until).getTime()>=now));
 const {data:calendarLessons}=canAccessAll?await supabase.from("lessons").select("id,title,description,release_at").eq("course_id",id).not("release_at","is",null).gte("release_at",monthStart.toISOString()).lt("release_at",monthEnd.toISOString()):{data:[]};
 const quizIds=(quizRows||[]).filter((q:any)=>q.available_from&&new Date(q.available_from)>=monthStart&&new Date(q.available_from)<monthEnd).map((q:any)=>q.id);
 const {data:calendarAttempts}=canAccessAll&&quizIds.length?await supabase.from("quiz_attempts").select("quiz_id,passed,submitted_at").eq("student_id",user!.id).in("quiz_id",quizIds).order("submitted_at",{ascending:false}):{data:[]};
 const latestAttempts=new Map<string,any>();for(const attempt of calendarAttempts||[])if(!latestAttempts.has(attempt.quiz_id))latestAttempts.set(attempt.quiz_id,attempt);
 const {data:calendarActivities}=canAccessAll?await supabase.from("activities").select("id,title,description,starts_at").eq("course_id",id).eq("is_published",true).eq("is_visible",true).not("starts_at","is",null).gte("starts_at",monthStart.toISOString()).lt("starts_at",monthEnd.toISOString()):{data:[]};
 const courseCalendarItems:LearningCalendarItem[]=[
  ...(calendarLessons||[]).map((lesson:any)=>({id:"lesson-"+lesson.id,date:lesson.release_at,title:lesson.title,description:lesson.description,courseTitle:course.title,kind:"lesson" as const,status:completedIds.includes(lesson.id)?"green" as const:"red" as const,href:"/courses/"+id})),
  ...(quizRows||[]).filter((quiz:any)=>quiz.available_from&&new Date(quiz.available_from)>=monthStart&&new Date(quiz.available_from)<monthEnd).map((quiz:any)=>{const attempt=latestAttempts.get(quiz.id);return {id:"quiz-"+quiz.id,date:quiz.available_from,title:quiz.title,description:quiz.description,courseTitle:course.title,kind:"quiz" as const,status:!attempt?"yellow" as const:attempt.passed?"green" as const:"red" as const,href:"/courses/"+id}}),
  ...(calendarActivities||[]).map((activity:any)=>({id:"activity-"+activity.id,date:activity.starts_at,title:activity.title,description:activity.description,courseTitle:course.title,kind:"event" as const,status:"neutral" as const,href:"/activities/"+activity.id})),
  ...(course.starts_at&&course.starts_at>=monthStart.toISOString()&&course.starts_at<monthEnd.toISOString()?[{id:"course-open-"+id,date:course.starts_at,title:"فتح الدورة",courseTitle:course.title,kind:"course" as const,status:"neutral" as const}]:[]),
  ...(course.ends_at&&course.ends_at>=monthStart.toISOString()&&course.ends_at<monthEnd.toISOString()?[{id:"course-close-"+id,date:course.ends_at,title:"إغلاق الدورة",courseTitle:course.title,kind:"course" as const,status:"neutral" as const}]:[])
 ];

 const dateText=(value:string)=>new Intl.DateTimeFormat("ar-QA",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Qatar"}).format(new Date(value));
 const percent=lessons.length?Math.round(completedIds.length/lessons.length*100):0;
 return <main dir="rtl" className="min-h-screen bg-[#f6f5ef] text-[#173d32]">
  <header className="sticky top-0 z-30 border-b border-[#e8e5dc] bg-white/95 backdrop-blur"><div className="container flex h-[68px] items-center justify-between"><Link href="/" className="flex items-center gap-2 text-xl font-extrabold text-[#123d2c]"><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#eaf0e8]"><BookOpen size={19}/></span>مِداد</Link><Link href="/dashboard" className="rounded-full border border-[#e4e7dd] px-4 py-2 text-xs font-bold text-[#41694a]">مساحة الطالب</Link></div></header>
  <div className="container max-w-6xl py-6 sm:py-9">
   <Link href="/courses" className="inline-flex items-center gap-2 text-xs font-bold text-stone-500 transition hover:text-[#174832]"><ArrowRight size={15}/> كل الدورات</Link>
   <section className="course-detail-hero relative mt-5 overflow-hidden rounded-[28px] bg-gradient-to-br from-[#123d2c] via-[#174832] to-[#286044] p-6 text-white shadow-[0_18px_45px_rgba(18,61,44,.14)] sm:p-10">{course.cover_url&&<div className="course-detail-cover"><img src={course.cover_url} alt="" /></div>}
    <div className="pointer-events-none absolute -left-12 -top-16 h-64 w-64 rounded-full border border-[#e8c77f]/20"/><div className="pointer-events-none absolute -left-2 -top-6 h-44 w-44 rounded-full border border-[#e8c77f]/15"/>
    <div className="relative z-10 max-w-3xl"><div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-[#e8c77f]"><span>{course.category||"مسار علمي"}</span>{beforeCourseOpen&&course.show_coming_soon&&<span className="rounded-full border border-[#e8c77f]/40 bg-[#e8c77f]/15 px-3 py-1 text-[#f2d99f]">قريبًا</span>}<span>•</span><span>{course.level||"جميع المستويات"}</span>{course.duration_label&&<><span>•</span><span>{course.duration_label}</span></>}</div>
     <h1 className="mt-4 text-2xl font-extrabold leading-tight sm:text-4xl">{course.title}</h1><p className="mt-4 max-w-2xl text-sm leading-8 text-white/75">{course.description||"مسار علمي منظم يرافقك في رحلة التعلم خطوةً خطوة."}</p>
     <div className="mt-6 flex flex-wrap items-center gap-3 text-[11px] text-white/75"><span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-2"><Layers3 size={14}/>{modules?.length||0} وحدة تعليمية</span><span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-2"><PlayCircle size={14}/>{lessons.length} محاضرة</span>{course.program_type&&<span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-2"><GraduationCap size={14}/>{course.program_type==="track"?"مسار":course.program_type==="program"?"برنامج":course.program_type==="series"?"سلسلة علمية":"دورة"}</span>}{course.starts_at&&<span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-2"><CalendarDays size={14}/>تبدأ {dateText(course.starts_at)}</span>}{course.ends_at&&<span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-2"><Clock3 size={14}/>تنتهي {dateText(course.ends_at)}</span>}</div>
    </div>
   </section>
   {enrollment&&availableCertificate&&<section className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e8dfc8] bg-[#fffdf7] p-4 shadow-sm"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#f3eddd] text-[#92743d]"><Award size={20}/></span><div><b className="text-sm text-[#294634]">شهادتك في هذه الدورة جاهزة</b><p className="mt-1 text-[11px] text-stone-500">يمكنك عرض الشهادة وطباعتها بصيغة PDF.</p></div></div><Link href={"/certificates/"+availableCertificate.id} className="inline-flex items-center gap-2 rounded-xl bg-[#174832] px-4 py-2.5 text-xs font-extrabold text-white"><Award size={14}/> عرض الشهادة</Link></section>}
   {enrollment&&<section className="mt-5 rounded-2xl border border-[#dfe8dc] bg-white p-5 shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3"><div><span className="text-[10px] font-bold text-[#8b9a87]">تقدّمك في هذه الدورة</span><div className="mt-1 flex items-center gap-2"><b className="text-xl text-[#214632]">{percent}%</b><span className="text-xs text-stone-400">{completedIds.length} من {lessons.length} محاضرة</span></div></div><span className="inline-flex items-center gap-2 rounded-full bg-[#edf3eb] px-3 py-2 text-[10px] font-bold text-[#47734d]"><CheckCircle2 size={14}/>{enrollment.status==="completed"?"دورة مكتملة":"مسجل في الدورة"}</span></div><div className="mt-4 h-2 overflow-hidden rounded-full bg-[#edf0e9]"><div className="h-full rounded-full bg-gradient-to-l from-[#c6a65e] to-[#34704a] transition-all" style={{width:percent+"%"}}/></div></section>}
<div className="mt-6"><MonthlyLearningCalendar items={courseCalendarItems} month={month} basePath={"/courses/"+id} heading="تقويم هذه الدورة فقط" description="مواعيد ومحاضرات واختبارات هذه الدورة دون غيرها."/></div>
   {courseAccessible?<CourseLearningContent modules={(modules||[]) as any[]} lessons={lessons} completedIds={completedIds} canAccessAll={canAccessAll} courseId={id}/>:<section className="mt-8 rounded-[24px] border border-[#e7e1d1] bg-[#fffdf7] p-6 text-center"><span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#f4eedf] text-[#92743d]"><Clock3 size={22}/></span><h2 className="mt-3 text-lg font-extrabold">{beforeCourseOpen?"لم يحن موعد فتح الدورة بعد":"انتهت مدة إتاحة الدورة"}</h2><p className="mt-2 text-sm leading-7 text-stone-500">{beforeCourseOpen&&course.starts_at?`تُفتح الدورة في ${dateText(course.starts_at)}`:course.ends_at?`أُغلقت الدورة في ${dateText(course.ends_at)}`:"محتوى الدورة غير متاح حاليًا."}</p></section>}
   {enrollment&&courseAccessible&&availableQuizzes.length>0&&<StudentQuizLauncher quizzes={availableQuizzes.map((quiz:any)=>({...quiz,course_title:course.title}))} heading="اختبار الدورة" description="اضغط لفتح مكان الاختبار، ولن تظهر تفاصيل الاختبار إلا بعد الضغط."/>}
   {!enrollment&&courseAccessible&&<section className="mt-8 flex flex-col gap-4 rounded-2xl border border-[#e7e1d1] bg-[#fffdf7] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"><div><b className="text-base text-[#214632]">ابدأ رحلتك في هذه الدورة</b><p className="mt-1 text-xs leading-6 text-stone-500">التحق بالدورة لفتح جميع المحاضرات ومتابعة إنجازك.</p></div><EnrollButton courseId={course.id} isOpen={course.enrollment_open!==false&&(!course.registration_closes_at||new Date(course.registration_closes_at).getTime()>=Date.now())}/></section>}
   {enrollment?.status==="completed"&&<div className="mt-6 flex items-center gap-2 rounded-xl bg-[#edf3eb] p-4 text-xs font-bold text-[#47734d]"><CheckCircle2 size={17}/> أتممت هذه الدورة، ويمكنك العودة إلى المحاضرات للمراجعة.</div>}
   <div className="mt-8 flex items-center justify-center gap-2 text-[10px] text-stone-400"><CalendarDays size={13}/> مِداد · يسري بنور اليقين</div>
  </div>
 </main>;
}
