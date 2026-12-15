import Link from "next/link";
import {notFound} from "next/navigation";
import {requireRootAdmin} from "@/lib/admin-access";
import AdminFrame from "@/components/admin-frame";
import {ArrowRight,ArrowLeft,BookOpen,CheckCircle2,ClipboardList,Award,GraduationCap} from "lucide-react";

type EnrollmentRow = {
 id:string;status:string;created_at:string;
 courses?:{id:string;title:string;course_modules?:{id:string;lessons?:{id:string;title:string}[] }[]}[] | null;
};

export default async function StudentProgressPage({params}:{params:Promise<{id:string}>}) {
 const {id}=await params;
 const {db}=await requireRootAdmin();
 const [{data:student},{data:enrollments},{data:progress},{data:attempts},{data:certificates}] = await Promise.all([
  db.from("profiles").select("id,full_name,role,created_at").eq("id",id).maybeSingle(),
  db.from("enrollments").select("id,status,created_at,courses(id,title,course_modules(id,lessons(id,title)))").eq("user_id",id).order("created_at",{ascending:false}),
  db.from("lesson_progress").select("id,lesson_id,completed_at,lessons(id,title,course_id)").eq("student_id",id).order("completed_at",{ascending:false}),
  db.from("quiz_attempts").select("id,quiz_id,score,passed,submitted_at,quizzes(id,title,course_id,courses(title))").eq("student_id",id).order("submitted_at",{ascending:false}).limit(100),
  db.from("certificates").select("id,certificate_number,issue_type,issued_at,revoked_at,course_id,courses(title)").eq("student_id",id).order("issued_at",{ascending:false})
 ]);
 if(!student)notFound();
 const enrollmentRows=(enrollments||[]) as any[];\n const attemptRows=(attempts||[]) as any[];\n const certificateRows=(certificates||[]) as any[];\n const completedIds=new Set((progress||[]).map((x:any)=>x.lesson_id));
 const totalLessons=enrollmentRows.reduce((n:number,e:any)=>{const course=Array.isArray(e.courses)?e.courses[0]:e.courses;return n+(course?.course_modules||[]).reduce((m:number,mod:any)=>m+(mod.lessons||[]).length,0);},0);
 const completedLessons=(progress||[]).length;
 const passedAttempts=(attempts||[]).filter((x:any)=>x.passed).length;
 return <AdminFrame title="ملف الطالب" description="متابعة الالتحاقات وإنجاز الدروس ونتائج الاختبارات والشهادات الصادرة.">
  <div className="mb-4"><Link href="/admin/students" className="inline-flex items-center gap-2 text-sm font-bold text-[#315e43]"><ArrowRight size={16}/> العودة إلى قائمة الطلاب</Link></div>
  <section className="admin-panel">
   <div className="admin-panel-heading"><div><span className="section-eyebrow">الملف التعليمي</span><h2>{student.full_name||"طالب بلا اسم"}</h2><p className="admin-panel-desc">تاريخ إنشاء الحساب: {new Date(student.created_at).toLocaleDateString("ar")}</p></div><span className="admin-panel-icon"><GraduationCap size={22}/></span></div>
   <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
    <div className="rounded-2xl bg-[#f6f7f2] p-4"><BookOpen size={19}/><small className="mt-2 block text-stone-500">الدورات</small><b className="mt-1 block text-2xl">{enrollmentRows.length}</b></div>
    <div className="rounded-2xl bg-[#f6f7f2] p-4"><CheckCircle2 size={19}/><small className="mt-2 block text-stone-500">الدروس المنجزة</small><b className="mt-1 block text-2xl">{completedLessons}</b><small className="text-stone-500">من {totalLessons} درسًا</small></div>
    <div className="rounded-2xl bg-[#f6f7f2] p-4"><ClipboardList size={19}/><small className="mt-2 block text-stone-500">محاولات الاختبار</small><b className="mt-1 block text-2xl">{attemptRows.length}</b></div>
    <div className="rounded-2xl bg-[#f6f7f2] p-4"><Award size={19}/><small className="mt-2 block text-stone-500">الشهادات السارية</small><b className="mt-1 block text-2xl">{certificateRows.filter((x:any)=>!x.revoked_at).length}</b></div>
   </div>
  </section>

  <section className="admin-panel mt-4">
   <div className="admin-panel-heading"><div><span className="section-eyebrow">المسار التعليمي</span><h2>الدورات والإنجاز</h2></div></div>
   {enrollments?.length?(enrollments as EnrollmentRow[]).map((e)=>{
    const course=Array.isArray(e.courses)?e.courses[0]:e.courses;
    const lessons=(course?.course_modules||[]).flatMap(m=>m.lessons||[]);
    const done=lessons.filter(l=>completedIds.has(l.id)).length;
    const percent=lessons.length?Math.round(done*100/lessons.length):0;
    return <article key={e.id} className="mb-4 rounded-2xl border border-stone-100 p-4 last:mb-0">
     <div className="flex flex-wrap items-center justify-between gap-2"><div><b>{course?.title||"دورة"}</b><small className="mt-1 block text-stone-500">تاريخ التسجيل: {new Date(e.created_at).toLocaleDateString("ar")}</small></div><span className={e.status==="completed"?"admin-status published":e.status==="cancelled"?"admin-status cancelled":"admin-status draft"}>{e.status==="completed"?"مكتملة":e.status==="cancelled"?"ملغاة":"نشطة"}</span></div>
     <div className="mt-4 flex items-center justify-between text-xs"><span className="text-stone-500">إنجاز الدروس</span><b>{done} / {lessons.length} · {percent}%</b></div>
     <div className="mt-2 h-2 overflow-hidden rounded-full bg-stone-100"><div className="h-full rounded-full bg-[#477653]" style={{width:percent+"%"}}/></div>
     {lessons.length>0&&<div className="mt-3 grid gap-2 sm:grid-cols-2">{lessons.map(l=><div key={l.id} className="flex items-center gap-2 text-xs text-stone-600"><CheckCircle2 size={14} className={completedIds.has(l.id)?"text-[#477653]":"text-stone-300"}/><span>{l.title}</span></div>)}</div>}
     <div className="mt-3"><Link href={"/courses/"+course?.id} className="inline-flex items-center gap-1 text-xs font-bold text-[#315e43]">فتح الدورة <ArrowLeft size={13}/></Link></div>
    </article>;
   }):<div className="admin-empty"><BookOpen size={25}/><b>لا توجد دورات مسجل بها هذا الطالب</b></div>}
  </section>

  <section className="admin-panel mt-4">
   <div className="admin-panel-heading"><div><span className="section-eyebrow">التقييم والتحصيل</span><h2>سجل محاولات الاختبارات</h2><p className="admin-panel-desc">تُعرض الدرجات وحالة الاجتياز فقط، دون كشف إجابات الطالب أو مفاتيح التصحيح.</p></div><span className="admin-panel-icon"><ClipboardList size={20}/></span></div>
   {attemptRows.length?attemptRows.map((a:any)=>{const quiz=Array.isArray(a.quizzes)?a.quizzes[0]:a.quizzes;const quizCourse=Array.isArray(quiz?.courses)?quiz.courses[0]:quiz?.courses;return <article key={a.id} className="admin-course-row"><span className="admin-course-symbol"><ClipboardList size={18}/></span><div className="admin-course-info"><b>{quiz?.title||"اختبار"}</b><small>{quizCourse?.title||"دورة"} · {new Date(a.submitted_at).toLocaleString("ar")}</small></div><b className="text-sm">{Number(a.score).toFixed(1)}%</b><span className={a.passed?"admin-status published":"admin-status cancelled"}>{a.passed?"اجتاز":"لم يجتز"}</span></article>}):<div className="admin-empty"><ClipboardList size={25}/><b>لا توجد محاولات مسجلة</b></div>}
   <p className="mt-3 text-xs text-stone-500">عدد مرات الاجتياز: {passedAttempts}</p>
  </section>

  <section className="admin-panel mt-4">
   <div className="admin-panel-heading"><div><span className="section-eyebrow">ثمرة التعلم</span><h2>الشهادات الصادرة</h2></div><span className="admin-panel-icon"><Award size={20}/></span></div>
   {certificateRows.length?certificateRows.map((c:any)=>{const certCourse=Array.isArray(c.courses)?c.courses[0]:c.courses;return <article key={c.id} className="admin-course-row"><span className="admin-course-symbol"><Award size={18}/></span><div className="admin-course-info"><b>{certCourse?.title||"شهادة"}</b><small>{c.certificate_number} · {c.issue_type==="manual"?"يدوية":"آلية"} · {new Date(c.issued_at).toLocaleDateString("ar")}</small></div><span className={c.revoked_at?"admin-status cancelled":"admin-status published"}>{c.revoked_at?"ملغاة":"سارية"}</span><Link href={"/certificates/"+c.id} className="text-xs font-bold text-[#315e43]">عرض</Link></article>}):<div className="admin-empty"><Award size={25}/><b>لا توجد شهادات صادرة لهذا الطالب</b></div>}
  </section>
 </AdminFrame>;
}
