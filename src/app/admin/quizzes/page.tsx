import Link from "next/link";
import {requireStaffPermission} from "@/lib/admin-access";
import AdminFrame from "@/components/admin-frame";
import {createQuiz} from "./actions";
import {ClipboardCheck,ArrowLeft,Plus,BookOpen,FileQuestion} from "lucide-react";
export default async function QuizzesAdmin({searchParams}:{searchParams:Promise<{courseId?:string}>}){\n const params=await searchParams;const selectedCourseId=params.courseId||"";
 const {db}=await requireStaffPermission("manage_courses");
 const [{data:courses},{data:quizzes}]=await Promise.all([db.from("courses").select("id,title").order("created_at",{ascending:false}),db.from("quizzes").select("id,title,course_id,pass_percentage,published,time_limit_minutes,created_at").order("created_at",{ascending:false})]);
 const rows=(quizzes||[]).map(q=>({...q,courseTitle:courses?.find(c=>c.id===q.course_id)?.title||"دورة غير معروفة"}));
 return <AdminFrame title="الاختبارات" description="أنشئ اختبارات مستقلة واربط كل اختبار بالدورة التي يتبعها، ثم أدر الأسئلة والدرجات والنشر.">
  <div className="grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(300px,.85fr)]">
   <section className="admin-panel"><div className="admin-panel-heading"><div><span className="section-eyebrow">مكتبة التقييمات</span><h2>الاختبارات المنشأة</h2></div><span className="admin-panel-icon"><ClipboardCheck size={20}/></span></div>
    {rows.length?<div className="mt-4 space-y-3">{rows.map(q=><article key={q.id} className="rounded-2xl border border-[#e2e8e1] bg-[#fffefa] p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h3 className="font-extrabold text-[#173d32]">{q.title}</h3><p className="mt-1 flex items-center gap-1.5 text-xs text-stone-500"><BookOpen size={13}/>{q.courseTitle}</p><p className="mt-2 text-[11px] text-stone-400">درجة الاجتياز {q.pass_percentage}% {q.time_limit_minutes?("· "+q.time_limit_minutes+" دقيقة"):"· بلا حد زمني"}</p></div><span className={q.published?"admin-status published":"admin-status draft"}>{q.published?"منشور":"مسودة"}</span></div><Link href={"/admin/quizzes/"+q.id} className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-[#1d7464] px-4 py-3 text-sm font-bold text-white">فتح محرر الاختبار <ArrowLeft size={15}/></Link></article>)}</div>:<div className="admin-empty mt-4"><FileQuestion size={26}/><b>لم تنشئ اختبارات بعد</b><p>ابدأ بإنشاء أول اختبار وربطه بدورته.</p></div>}
   </section>
   <section className="admin-panel h-fit"><div className="admin-panel-heading"><div><span className="section-eyebrow">اختبار جديد</span><h2>إنشاء اختبار</h2></div><span className="admin-panel-icon"><Plus size={20}/></span></div>
    <form action={createQuiz} className="mt-5 grid gap-4"><label className="grid gap-2 text-sm font-bold text-[#355744]">اسم الاختبار<input name="title" required placeholder="مثال: اختبار الوحدة الأولى" className="rounded-xl border border-stone-200 bg-white p-3 font-normal"/></label><label className="grid gap-2 text-sm font-bold text-[#355744]">الدورة المرتبط بها<select name="course_id" required defaultValue={selectedCourseId} className="rounded-xl border border-stone-200 bg-white p-3 font-normal"><option value="" disabled>اختر الدورة</option>{(courses||[]).map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></label><label className="grid gap-2 text-sm font-bold text-[#355744]">درجة النجاح (%)<input name="pass_percentage" type="number" min="1" max="100" defaultValue="70" className="rounded-xl border border-stone-200 bg-white p-3 font-normal"/></label><button className="flex items-center justify-center gap-2 rounded-xl bg-[#1d7464] p-3 font-bold text-white">إنشاء ومتابعة إعداد الأسئلة <ArrowLeft size={16}/></button>{!courses?.length&&<p className="text-xs text-amber-700">أنشئ دورة أولًا حتى تتمكن من ربط الاختبار بها.</p>}</form>
   </section>
  </div>
 </AdminFrame>;
}
