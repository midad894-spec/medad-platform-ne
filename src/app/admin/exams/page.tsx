import {requireStaffPermission} from "@/lib/admin-access";
import AdminFrame from "@/components/admin-frame";
import QuizSection from "../courses/[id]/quiz-section";
import {ClipboardList,GraduationCap} from "lucide-react";

export default async function ExamsAdmin(){
 const {db}=await requireStaffPermission("manage_courses");
 const [{data:courses},{data:quizzes}] = await Promise.all([
  db.from("courses").select("id,title,category,level").order("created_at",{ascending:false}),
  db.from("quizzes").select("id,course_id,title,pass_percentage,published,quiz_questions(id,question,options,correct_option,sort_order)").order("title")
 ]);
 const rows=(quizzes||[]) as any[];
 return <AdminFrame title="الاختبارات والنتائج" description="مساحة مستقلة لإنشاء اختبارات الدورات وتحرير أسئلتها ونشرها ومراجعة إعداداتها.">
  <div className="mb-6 rounded-3xl bg-[#174832] p-6 text-white">
   <div className="flex items-center gap-3"><span className="rounded-xl bg-white/10 p-3"><ClipboardList size={23}/></span><div><p className="text-xs text-[#e8c77f]">إدارة التقييم</p><h2 className="mt-1 text-2xl font-bold">الاختبارات منفصلة عن المحاضرات</h2></div></div>
   <p className="mt-3 text-sm leading-7 text-white/75">اختر الدورة التي تريد إدارة اختباراتِها. لن تظهر أدوات الاختبارات داخل صفحة إعداد محتوى المحاضرات.</p>
   <div className="mt-4 flex flex-wrap gap-3 text-xs"><span className="rounded-full bg-white/10 px-3 py-2">الدورات: {courses?.length||0}</span><span className="rounded-full bg-white/10 px-3 py-2">الاختبارات: {rows.length}</span></div>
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
 </AdminFrame>;
}
