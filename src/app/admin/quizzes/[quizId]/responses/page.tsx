import Link from "next/link";
import {notFound} from "next/navigation";
import {requireStaffPermission} from "@/lib/admin-access";
import AdminFrame from "@/components/admin-frame";
import {ArrowRight,ClipboardList,CheckCircle2,XCircle} from "lucide-react";
export default async function QuizResponses({params}:{params:Promise<{quizId:string}>}){
 const {quizId}=await params;const {db}=await requireStaffPermission("manage_courses");
 const [{data:quiz},{data:attempts,error}]=await Promise.all([
  db.from("quizzes").select("id,title,course_id").eq("id",quizId).maybeSingle(),
  db.from("quiz_attempts").select("id,student_id,score,passed,answers,submitted_at").eq("quiz_id",quizId).order("submitted_at",{ascending:false})
 ]);
 if(!quiz)notFound();
 return <AdminFrame title="استجابات الاختبار" description={"إجابات الطلاب ونتائجهم في: "+quiz.title}>
  <Link href={"/admin/quizzes/"+quizId} className="mb-4 inline-flex items-center gap-2 text-sm font-bold text-[#527060]"><ArrowRight size={16}/>العودة إلى محرر الاختبار</Link>
  <section className="admin-panel"><div className="admin-panel-heading"><div><span className="section-eyebrow">سجل الإجابات</span><h2>الاستجابات ({attempts?.length||0})</h2></div><div className="flex items-center gap-2"><a href={"/admin/quizzes/"+quizId+"/responses/export"} className="rounded-xl border border-[#dce5dc] bg-white px-3 py-2 text-xs font-bold text-[#1d6b5c]">تصدير CSV</a><span className="admin-panel-icon"><ClipboardList size={20}/></span></div></div>
  {error?<p className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">تعذر تحميل سجل الاستجابات: {error.message}</p>:attempts?.length?<div className="mt-4 space-y-3">{attempts.map((a:any,i:number)=><details key={a.id} className="rounded-xl border border-[#e2e8e1] bg-[#fffefa] p-4"><summary className="flex cursor-pointer flex-wrap items-center justify-between gap-3"><div><b className="text-sm text-[#173d32]">استجابة رقم {attempts.length-i}</b><p className="mt-1 text-[11px] text-stone-500">{a.submitted_at?new Date(a.submitted_at).toLocaleString("ar-QA",{timeZone:"Asia/Qatar"}):"وقت الإرسال غير متاح"}</p></div><span className="flex items-center gap-2 text-sm font-extrabold">{a.passed?<CheckCircle2 size={17} className="text-emerald-700"/>:<XCircle size={17} className="text-amber-700"/>}{a.score}%</span></summary><div className="mt-4 border-t pt-3"><p className="text-xs text-stone-500">معرّف الطالب: <b dir="ltr">{a.student_id}</b> · {a.passed?"اجتاز الاختبار":"لم يجتز الاختبار"}</p><h3 className="mt-3 text-sm font-bold">الإجابات المرسلة</h3><pre dir="auto" className="mt-2 overflow-x-auto whitespace-pre-wrap break-words rounded-xl bg-[#f5f7f2] p-3 text-xs leading-6">{JSON.stringify(a.answers,null,2)}</pre></div></details>)}</div>:<div className="admin-empty mt-4"><ClipboardList size={26}/><b>لا توجد استجابات حتى الآن</b><p>ستظهر هنا محاولات الطلاب بعد تسليم الاختبار.</p></div>}
  </section>
 </AdminFrame>;
}
