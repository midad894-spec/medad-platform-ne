import Link from "next/link";
import {notFound} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {BookOpen,ArrowRight,LockKeyhole} from "lucide-react";
import EnrollButton from "./enroll-button";
function releaseLabel(value:string){return new Intl.DateTimeFormat("ar-QA",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Qatar"}).format(new Date(value));}
export default async function CourseDetails({params}:{params:Promise<{id:string}>}){
 const {id}=await params;const supabase=await createClient();
 const {data:course}=await supabase.from("courses").select("id,title,description,level,category,duration_label,program_type,enrollment_open").eq("id",id).eq("published",true).maybeSingle();if(!course)notFound();
 const [{data:quizzes},{data:modules},{data:lessonRows}]=await Promise.all([
  supabase.from("quizzes").select("id,title").eq("course_id",id).eq("published",true),
  supabase.from("course_modules").select("id,title,sort_order").eq("course_id",id).order("sort_order"),
  supabase.rpc("get_course_lesson_outline",{p_course_id:id})
 ]);
 const now=Date.now();
 return <main dir="rtl" className="min-h-screen bg-[#f7f6f0]"><header className="border-b bg-white"><div className="container flex h-20 items-center justify-between"><Link href="/" className="text-2xl font-bold text-[#123d2c]">مِداد</Link><Link href="/dashboard" className="text-sm font-bold">مساحة الطالب</Link></div></header><div className="container py-12">
 <Link href="/courses" className="inline-flex items-center gap-2 text-sm text-stone-500"><ArrowRight size={16}/> كل الدورات</Link>
 <section className="hero-pattern mt-6 rounded-3xl p-8 text-white md:p-12"><BookOpen className="mb-6 text-medad-gold" size={32}/><div className="flex flex-wrap gap-2 text-sm text-medad-gold"><span>{course.category||"عام"}</span><span>· {course.level}</span>{course.duration_label&&<span>· {course.duration_label}</span>}</div><h1 className="mt-3 text-3xl font-bold">{course.title}</h1><p className="mt-4 max-w-2xl leading-8 text-white/75">{course.description}</p></section>
 <div className="mt-10 flex items-center justify-between gap-3"><h2 className="text-2xl font-bold text-[#173d32]">محتوى الدورة</h2><span className="text-xs text-stone-500">{lessonRows?.length||0} درسًا</span></div>
 {modules?.length?modules.map((m:any)=><section key={m.id} className="glass mt-4 rounded-2xl p-5 sm:p-6"><h3 className="font-bold">{m.title}</h3><ul className="mt-3 space-y-2">{(lessonRows||[]).filter((l:any)=>l.module_id===m.id).sort((a:any,b:any)=>a.sort_order-b.sort_order).map((l:any)=>{const locked=!!l.release_at&&new Date(l.release_at).getTime()>now;return <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-3 text-sm">{locked?<><span className="font-medium text-stone-500">{l.title}</span><span className="inline-flex items-center gap-2 rounded-full bg-[#f4eedf] px-3 py-1.5 text-[11px] font-bold text-[#8d6d2f]"><LockKeyhole size={13}/> يفتح {releaseLabel(l.release_at)}</span></>:<><Link href={`/learn/${l.id}`} className="font-medium underline decoration-stone-300 underline-offset-4">{l.title}</Link>{l.is_preview&&<span className="text-xs text-amber-700">معاينة</span>}</>}</li>})}</ul></section>):<p className="mt-5 text-stone-500">سيُضاف محتوى الدورة قريبًا.</p>}
 {quizzes&&quizzes.length>0&&<section className="glass mt-8 rounded-3xl p-6"><h2 className="text-xl font-bold">اختبارات الدورة</h2>{quizzes.map(q=><Link key={q.id} href={`/quizzes/${q.id}`} className="mt-4 block rounded-xl bg-medad-cream p-4 font-bold">{q.title}</Link>)}</section>}
 <EnrollButton courseId={course.id} isOpen={course.enrollment_open!==false}/>
 </div></main>;
}
