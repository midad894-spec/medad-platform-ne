import {requireStaffPermission} from "@/lib/admin-access";
import AdminFrame from "@/components/admin-frame";
import QuizSection from "../courses/[id]/quiz-section";
import {ClipboardList,GraduationCap} from "lucide-react";

export default async function ExamsAdmin(){
 const {db}=await requireStaffPermission("manage_courses");
 const [{data:courses},{data:quizzes},{data:attempts}] = await Promise.all([
  db.from("courses").select("id,title,category,level").order("created_at",{ascending:false}),
  db.from("quizzes").select("id,course_id,title,pass_percentage,published,quiz_questions(id,question,options,correct_option,sort_order)").order("title"),
  db.from("quiz_attempts").select("id,score,passed,submitted_at,quizzes(title,course_id),profiles(full_name)").order("submitted_at",{ascending:false}).limit(200)
 ]);
 const rows=(quizzes||[]) as any[];\n const attemptRows=(attempts||[]) as any[];
 return <AdminFrame title="الاختبارات والنتائج" description="مساحة مستقلة لإنشاء اختبارات الدورات وتحرير أسئلتها ونشرها ومراجعة إعداداتها.">
  <div className="mb-6 rounded-3xl bg-[#174832] p-6 text-white">
   <div className="flex items-center gap-3"><span className="rounded-xl bg-white/10 p-3"><ClipboardList size={23}/></span><div><p className="text-xs text-[#e8c77f]">إدارة التقييم</p><h2 className="mt-1 text-2xl font-bold">الاختبارات منفصلة عن المحاضرات</h2></div></div>
   <p className="mt-3 text-sm leading-7 text-white/75">اختر الدورة التي تريد إدارة اختباراتِها. لن تظهر أدوات الاختبارات داخل صفحة إعداد محتوى المحاضرات.</p>
   <div className="mt-4 flex flex-wrap gap-3 text-xs"><span className="rounded-full bg-white/10 px-3 py-2">الدورات: {courses?.length||0}</span><span className="rounded-full bg-white/10 px-3 py-2">الاختبارات: {rows.length}</span><span className="rounded-full bg-white/10 px-3 py-2">المحاولات: {attemptRows.length}</span></div>
  </div>
  {courses?.length?courses.map((course:any)=>{
   const courseQuizzes=rows.filter(q=>q.course_id===course.id);
   return <section key={course.id} className="mb-6 overflow-hidden rounded-3xl border border-[#e6e0d3] bg-white shadow-sm">
    <div className="flex flex-wrap items-center gap-3 border-b border-[#eee9df] bg-[#fbfaf6] p-5">
     <span className="rounded-xl bg-[#edf3ed] p-3 text-[#24563b]"><GraduationCap size={20}/></span>
     <div className="min-w-0 flex-1"><h2 className="font-bold text-[#183d2d]">{course.title}</h2><p className="mt-1 text-xs text-stone-500">{course.category||"دون تصنيف"} · {course.level||"مستوى عام"}</p></div>
     <span className="rounded-full bg-[#e8f2e8] px-3 py-1 text-xs font-bold text-[#28603b]">{courseQuizzes.length} اختبار</span>
    </div>
    <div className="p-4 sm:p-5"><QuizSection courseId={course.id} quizzes={courseQuizzes}/></div>
   </section>;
  }):<div className="admin-empty"><GraduationCap size={26}/><b>لا توجد دورات لإضافة اختبارات إليها</b></div>}
  <section className="admin-panel mt-6">
   <div className="admin-panel-heading"><div><span className="section-eyebrow">سجل التقييم</span><h2>نتائج ومحاولات الطلاب</h2><p className="admin-panel-desc">يعرض السجل الدرجات وحالة الاجتياز دون عرض إجابات الطلاب أو مفاتيح التصحيح.</p></div><span className="admin-panel-icon"><ClipboardList size={20}/></span></div>
   {attemptRows.length?attemptRows.map((a:any)=>{const quiz=Array.isArray(a.quizzes)?a.quizzes[0]:a.quizzes;const profile=Array.isArray(a.profiles)?a.profiles[0]:a.profiles;return <article key={a.id} className="admin-course-row"><span className="admin-course-symbol"><ClipboardList size={18}/></span><div className="admin-course-info"><b>{profile?.full_name||"طالب"}</b><small>{quiz?.title||"اختبار"} · {new Date(a.submitted_at).toLocaleString("ar")}</small></div><b className="text-sm">{Number(a.score).toFixed(1)}%</b><span className={a.passed?"admin-status published":"admin-status cancelled"}>{a.passed?"اجتاز":"لم يجتز"}</span></article>}):<div className="admin-empty"><ClipboardList size={24}/><b>لا توجد محاولات اختبارات حتى الآن</b></div>}
   {attemptRows.length===200&&<p className="mt-3 text-xs text-stone-500">يُعرض أحدث 200 محاولة.</p>}
  </section>
 </AdminFrame>;
}
