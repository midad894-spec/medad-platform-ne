import Link from "next/link";
import {redirect,notFound} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import MonthlyLearningCalendar,{type LearningCalendarItem} from "@/components/monthly-learning-calendar";
import {ArrowRight,BookOpen,CalendarDays} from "lucide-react";

function validMonth(value?:string){
 if(!value||!/^\d{4}-\d{2}$/.test(value))return new Date();
 const [year,month]=value.split("-").map(Number);
 return month>=1&&month<=12&&year>=2000&&year<=2100?new Date(Date.UTC(year,month-1,1)):new Date();
}
function monthKey(date:Date){return date.toISOString().slice(0,7)}

export default async function CourseCalendar({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{month?:string}>}){
 const {id}=await params;const query=await searchParams;const month=validMonth(query.month);
 const year=month.getUTCFullYear(),monthNumber=month.getUTCMonth();
 const monthStart=new Date(Date.UTC(year,monthNumber,1)-3*60*60*1000);
 const monthEnd=new Date(Date.UTC(year,monthNumber+1,1)-3*60*60*1000);
 const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)redirect("/login");
 const [{data:course},{data:enrollment}]=await Promise.all([
  db.from("courses").select("id,title,starts_at,ends_at").eq("id",id).maybeSingle(),
  db.from("enrollments").select("id,status").eq("course_id",id).or(`user_id.eq.${user.id},student_id.eq.${user.id}`).in("status",["active","completed"]).maybeSingle()
 ]);
 if(!course)notFound();
 if(!enrollment)redirect("/courses/"+id);
 const [{data:lessons},{data:quizzes},{data:events}]=await Promise.all([
  db.from("lessons").select("id,title,description,release_at,course_id").eq("course_id",id).not("release_at","is",null).gte("release_at",monthStart.toISOString()).lt("release_at",monthEnd.toISOString()).order("release_at"),
  db.from("quizzes").select("id,title,description,available_from,course_id").eq("course_id",id).eq("published",true).not("available_from","is",null).gte("available_from",monthStart.toISOString()).lt("available_from",monthEnd.toISOString()).order("available_from"),
  db.from("activities").select("id,title,description,starts_at").eq("course_id",id).eq("is_published",true).eq("is_visible",true).not("starts_at","is",null).gte("starts_at",monthStart.toISOString()).lt("starts_at",monthEnd.toISOString()).order("starts_at")
 ]);
 const lessonIds=(lessons||[]).map((item:any)=>item.id),quizIds=(quizzes||[]).map((item:any)=>item.id);
 const [{data:doneRows},{data:attemptRows}]=await Promise.all([
  lessonIds.length?db.from("lesson_progress").select("lesson_id").eq("student_id",user.id).in("lesson_id",lessonIds):Promise.resolve({data:[] as any[]}),
  quizIds.length?db.from("quiz_attempts").select("quiz_id,passed,submitted_at").eq("student_id",user.id).in("quiz_id",quizIds).order("submitted_at",{ascending:false}):Promise.resolve({data:[] as any[]})
 ]);
 const done=new Set((doneRows||[]).map((row:any)=>row.lesson_id));const attempts=new Map<string,any>();
 for(const row of attemptRows||[])if(!attempts.has(row.quiz_id))attempts.set(row.quiz_id,row);
 const items:LearningCalendarItem[]=[
  ...(lessons||[]).map((item:any)=>({id:"lesson-"+item.id,date:item.release_at,title:item.title,description:item.description,courseTitle:course.title,kind:"lesson" as const,status:done.has(item.id)?"green" as const:"red" as const,href:"/learn/"+item.id})),
  ...(quizzes||[]).map((item:any)=>{const attempt=attempts.get(item.id);return{id:"quiz-"+item.id,date:item.available_from,title:item.title,description:item.description,courseTitle:course.title,kind:"quiz" as const,status:!attempt?"yellow" as const:attempt.passed?"green" as const:"red" as const,href:"/courses/"+id+"#quiz"};}),
  ...(events||[]).map((item:any)=>({id:"activity-"+item.id,date:item.starts_at,title:item.title,description:item.description,courseTitle:course.title,kind:"event" as const,status:"neutral" as const,href:"/activities/"+item.id}))
 ];
 if(course.starts_at&&course.starts_at>=monthStart.toISOString()&&course.starts_at<monthEnd.toISOString())items.push({id:"course-start-"+id,date:course.starts_at,title:"بداية الدورة",courseTitle:course.title,kind:"course",status:"neutral"});
 if(course.ends_at&&course.ends_at>=monthStart.toISOString()&&course.ends_at<monthEnd.toISOString())items.push({id:"course-end-"+id,date:course.ends_at,title:"ختام الدورة",courseTitle:course.title,kind:"course",status:"neutral"});
 const previous=new Date(Date.UTC(year,monthNumber-1,1)),next=new Date(Date.UTC(year,monthNumber+1,1));
 return <main className="courses-shell min-h-screen" dir="rtl">
  <header className="student-topbar"><div className="container flex h-[76px] items-center justify-between"><Link href="/" className="brand-lockup"><span className="brand-mark"><BookOpen size={22}/></span><span><b>مِداد</b><small>يَسْرِي بِنُورِ الْيَقِين</small></span></Link><Link href={"/courses/"+id} className="student-admin-link"><ArrowRight size={15}/> العودة إلى الدورة</Link></div></header>
  <section className="courses-hero"><div className="container"><span className="section-eyebrow">مُتَابَعَةُ الْمَسَار</span><h1>تقويم {course.title}</h1><p>مواعيد هذه الدورة وحدها؛ محاضراتها واختباراتها ولقاءاتها في تقويم واحد.</p></div></section>
  <section className="container courses-list-section"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2 text-sm font-bold text-[#31563d]"><CalendarDays size={18}/> تقويم الدورة</div><div className="flex gap-2"><Link className="rounded-full border border-[#dce5da] bg-white px-4 py-2 text-xs font-bold" href={"/courses/"+id+"/calendar?month="+monthKey(previous)}>الشهر السابق</Link><Link className="rounded-full border border-[#dce5da] bg-white px-4 py-2 text-xs font-bold" href={"/courses/"+id+"/calendar?month="+monthKey(next)}>الشهر التالي</Link></div></div><MonthlyLearningCalendar items={items} month={monthKey(month)} basePath={"/courses/"+id+"/calendar"} heading="مواعيد الدورة" description="الأيام الخالية تبقى هادئة، وتظهر حالة كل محاضرة أو اختبار في يومه."/></section>
 </main>;
}
