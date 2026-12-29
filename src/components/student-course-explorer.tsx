"use client";
import Link from "next/link";
import {useState} from "react";
import {ArrowLeft,BookOpen,CalendarDays,GraduationCap,Clock3,CheckCircle2} from "lucide-react";
type Course={id:string;title:string;description:string|null;cover_url:string|null;category:string|null;level:string|null;duration_label:string|null;starts_at:string|null;ends_at:string|null;program_type:string|null};
type Enrollment={course_id:string;status:string};
type Progress={course_id:string;progress_percent:number|null};
function dateLabel(value:string|null){return value?new Intl.DateTimeFormat("ar-QA",{dateStyle:"medium",timeZone:"Asia/Qatar"}).format(new Date(value)):null;}
export default function StudentCourseExplorer({courses,enrollments,progress}:{courses:Course[];enrollments:Enrollment[];progress:Progress[]}){
 const [scope,setScope]=useState<"all"|"mine">("mine");
 const enrolled=new Map(enrollments.map(x=>[x.course_id,x.status]));
 const visible=scope==="mine"?courses.filter(c=>enrolled.has(c.id)):courses;
 const progressByCourse=new Map(progress.map(x=>[x.course_id,Math.max(0,Math.min(100,Number(x.progress_percent)||0))]));
 return <section className="student-panel student-course-explorer" dir="rtl">
  <div className="student-panel-heading"><div><span className="section-eyebrow">مَسَارُكَ الْعِلْمِي</span><h2>الدورات والمسارات</h2><p className="mt-1 text-xs text-stone-500">تابع ما التحقت به، أو استكشف البرامج المتاحة للبدء في مسار جديد.</p></div><span className="student-cert-mark"><GraduationCap size={22}/></span></div>
  <div className="mb-5 flex flex-wrap items-center gap-2">
   <button type="button" onClick={()=>setScope("mine")} aria-pressed={scope==="mine"} className={`rounded-full border px-4 py-2 text-xs font-bold transition ${scope==="mine"?"border-[#174832] bg-[#174832] text-white shadow-sm":"border-[#dfe7dd] bg-white text-[#41634c] hover:bg-[#f2f6f0]"}`}>دوراتي <span className="mr-1 opacity-75">{enrollments.length}</span></button>
   <button type="button" onClick={()=>setScope("all")} aria-pressed={scope==="all"} className={`rounded-full border px-4 py-2 text-xs font-bold transition ${scope==="all"?"border-[#174832] bg-[#174832] text-white shadow-sm":"border-[#dfe7dd] bg-white text-[#41634c] hover:bg-[#f2f6f0]"}`}>كل البرامج <span className="mr-1 opacity-75">{courses.length}</span></button>
   <Link href="/courses" className="mr-auto inline-flex items-center gap-1 text-xs font-bold text-[#41694a]">استكشاف البرامج <ArrowLeft size={14}/></Link>
  </div>
  {visible.length?<div className="grid gap-4 sm:grid-cols-2">{visible.map(course=>{const status=enrolled.get(course.id);const percent=progressByCourse.get(course.id)||0;const isComplete=status==="completed"||percent>=100;return <article key={course.id} className="group overflow-hidden rounded-2xl border border-[#e5e8df] bg-[#fffefa] shadow-[0_3px_14px_rgba(26,58,43,.045)] transition hover:-translate-y-0.5 hover:border-[#b9cbb9] hover:shadow-md">
   <div className="relative h-36 overflow-hidden bg-gradient-to-br from-[#e9efe7] via-[#f4f1e7] to-[#dce8dc]">{course.cover_url?<img src={course.cover_url} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"/>:<div className="flex h-full items-center justify-center gap-3 text-[#41694a]"><span className="grid h-14 w-14 place-items-center rounded-2xl border border-white/70 bg-white/65"><BookOpen size={27}/></span><span className="text-xs font-bold tracking-wide">مِداد · مسار علمي</span></div>}
   <span className="absolute right-3 top-3 rounded-full border border-white/70 bg-white/90 px-3 py-1 text-[10px] font-bold text-[#315c40]">{course.category||"دورة علمية"}</span>
   {status&&<span className="absolute left-3 top-3 rounded-full bg-[#174832] px-3 py-1 text-[10px] font-bold text-white">{isComplete?"مكتملة":"ضمن دوراتك"}</span>}
   </div>
   <div className="p-4"><div className="mb-2 flex flex-wrap items-center gap-2 text-[10px] text-[#8b7747]">{course.level&&<span>{course.level}</span>}{course.duration_label&&<><span>•</span><span>{course.duration_label}</span></>}</div>
    <h3 className="line-clamp-2 text-base font-extrabold leading-7 text-[#173d32]">{course.title}</h3><p className="mt-2 line-clamp-2 min-h-[44px] text-xs leading-6 text-stone-500">{course.description||"مسار علمي منظم من برامج مِداد."}</p>
    {status&&<div className="mt-3"><div className="mb-1 flex justify-between text-[10px] text-stone-500"><span className="inline-flex items-center gap-1">{isComplete&&<CheckCircle2 size={12}/>} {isComplete?"اكتملت الدورة":"نسبة الإنجاز"}</span><b className="text-[#315c40]">{isComplete?100:percent}%</b></div><div className="h-2 overflow-hidden rounded-full bg-[#e9eee7]"><span className="block h-full rounded-full bg-gradient-to-l from-[#c1a875] to-[#4e8660]" style={{width:(isComplete?100:percent)+"%"}}/></div></div>}
    {(course.starts_at||course.ends_at)&&<div className="mt-3 flex flex-wrap gap-3 text-[10px] text-stone-500">{course.starts_at&&<span className="inline-flex items-center gap-1"><CalendarDays size={12}/>تبدأ {dateLabel(course.starts_at)}</span>}{course.ends_at&&<span className="inline-flex items-center gap-1"><Clock3 size={12}/>تنتهي {dateLabel(course.ends_at)}</span>}</div>}
    <div className="mt-4 grid grid-cols-2 gap-2"><Link href={"/courses/"+course.id} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#174832] px-3 py-3 text-xs font-bold text-white transition hover:bg-[#205d40]">{status?"متابعة الدورة":"استكشف الدورة"} <ArrowLeft size={14}/></Link>{status?<Link href={"/courses/"+course.id+"/calendar"} className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#dce5da] bg-[#f8faf6] px-3 py-3 text-xs font-bold text-[#41694a]"><CalendarDays size={14}/> تقويم الدورة</Link>:<span className="flex items-center justify-center rounded-xl bg-[#f5f3ec] px-2 py-3 text-[10px] text-stone-500">التحق لفتح التقويم</span>}</div>
   </div></article>})}</div>:<div className="rounded-2xl border border-dashed border-[#dce4da] bg-[#fafbf8] px-5 py-9 text-center"><BookOpen size={28} className="mx-auto text-[#8a9a8c]"/><b className="mt-3 block text-sm text-[#315342]">{scope==="mine"?"لم تلتحق بدورة بعد":"لا توجد دورات منشورة حاليًا"}</b><p className="mt-2 text-xs leading-6 text-stone-500">{scope==="mine"?"اختر «كل البرامج» لتصفح الدورات المتاحة والالتحاق بما يناسبك.":"ستظهر هنا الدورات التي تتيحها الإدارة للنشر."}</p>{scope==="mine"&&<button onClick={()=>setScope("all")} className="mt-4 rounded-xl bg-[#174832] px-5 py-2.5 text-xs font-bold text-white">عرض كل البرامج</button>}</div>}
 </section>;
}
