import Link from "next/link";
import {notFound} from "next/navigation";
import {requireStaffPermission} from "@/lib/admin-access";
import AdminFrame from "@/components/admin-frame";
import {ArrowRight,CheckCircle2,Clock3,XCircle,Users} from "lucide-react";

export default async function CourseProgress({params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 const {db}=await requireStaffPermission("view_course_progress");
 const [{data:course},{data:enrollments},{data:lessons},{data:quizzes}]=await Promise.all([
  db.from("courses").select("id,title").eq("id",id).maybeSingle(),
  db.from("enrollments").select("id,user_id,status").eq("course_id",id).in("status",["active","completed"]).order("created_at",{ascending:false}),
  db.from("lessons").select("id,title").eq("course_id",id),
  db.from("quizzes").select("id,title").eq("course_id",id).eq("published",true)
 ]);
 if(!course)notFound();
 const enrollmentRows=enrollments||[];
 const studentIds=[...new Set(enrollmentRows.map((row:any)=>row.user_id).filter(Boolean))];
 const lessonIds=(lessons||[]).map((row:any)=>row.id);
 const quizIds=(quizzes||[]).map((row:any)=>row.id);
 const [{data:profiles},{data:progress},{data:attempts}]=await Promise.all([
  studentIds.length?db.from("profiles").select("id,full_name").in("id",studentIds):Promise.resolve({data:[]}),
  studentIds.length&&lessonIds.length?db.from("lesson_progress").select("student_id,lesson_id").in("student_id",studentIds).in("lesson_id",lessonIds):Promise.resolve({data:[]}),
  studentIds.length&&quizIds.length?db.from("quiz_attempts").select("student_id,quiz_id,submitted_at").in("student_id",studentIds).in("quiz_id",quizIds):Promise.resolve({data:[]})
 ]);
 const profileMap=new Map((profiles||[]).map((p:any)=>[p.id,p.full_name]));
 const rows=enrollmentRows.map((enrollment:any)=>{
  const doneLessonIds=new Set((progress||[]).filter((p:any)=>p.student_id===enrollment.user_id).map((p:any)=>p.lesson_id));
  const completedLessons=lessonIds.filter((lessonId:string)=>doneLessonIds.has(lessonId)).length;
  const lessonsComplete=lessonIds.length>0&&completedLessons===lessonIds.length;
  const submittedQuizIds=new Set((attempts||[]).filter((a:any)=>a.student_id===enrollment.user_id).map((a:any)=>a.quiz_id));
  const completedQuizzes=quizIds.filter((quizId:string)=>submittedQuizIds.has(quizId)).length;
  const homeworkComplete=quizIds.length===0||completedQuizzes===quizIds.length;
  const status=lessonsComplete?(homeworkComplete?"complete":"homework"): "incomplete";
  return {id:enrollment.id,name:profileMap.get(enrollment.user_id)||"طالب بلا اسم",completedLessons,totalLessons:lessonIds.length,completedQuizzes,totalQuizzes:quizIds.length,status};
 });
 const styles={complete:"bg-emerald-50 text-emerald-700 border-emerald-100",homework:"bg-amber-50 text-amber-700 border-amber-100",incomplete:"bg-rose-50 text-rose-700 border-rose-100"};
 const labels={complete:"أتمّ المقرر",homework:"استمع ولم يُنجز الواجب",incomplete:"لم يُتمّ المحاضرات"};
 return <AdminFrame title="متابعة إنجاز المقرر" description={"متابعة استماع الطلاب للمحاضرات وتسليم الاختبارات/الواجبات في: "+course.title}>
  <Link href={"/admin/courses/"+id} className="mb-4 inline-flex items-center gap-2 text-sm font-bold text-[#527060]"><ArrowRight size={16}/>العودة إلى إدارة محتوى الدورة</Link>
  <section className="admin-panel">
   <div className="admin-panel-heading"><div><span className="section-eyebrow">مؤشر الإنجاز</span><h2>{course.title}</h2><p className="mt-1 text-xs text-stone-500">الأخضر: أتم المحاضرات والواجبات المطلوبة، الأصفر: أتم المحاضرات وبقي واجب، الأحمر: لم يُكمل المحاضرات.</p></div><span className="admin-panel-icon"><Users size={20}/></span></div>
   <div className="mb-4 flex flex-wrap gap-2 text-[11px] font-bold">
    <span className={"rounded-full border px-3 py-1.5 "+styles.complete}>أخضر · أتمّ المقرر</span>
    <span className={"rounded-full border px-3 py-1.5 "+styles.homework}>أصفر · الواجب لم يُنجز</span>
    <span className={"rounded-full border px-3 py-1.5 "+styles.incomplete}>أحمر · لم يُتمّ المحاضرات</span>
   </div>
   {!lessonIds.length&&<p className="mb-3 rounded-xl border border-rose-100 bg-rose-50 p-3 text-xs text-rose-700">لا توجد محاضرات مضافة إلى هذه الدورة بعد؛ لذلك لا يُحتسب أي طالب مكتملًا.</p>}
   {rows.length?<div className="overflow-x-auto"><table className="w-full min-w-[620px] border-collapse text-right text-xs"><thead><tr className="border-b border-stone-200 text-stone-500"><th className="px-3 py-3 font-bold">الطالب</th><th className="px-3 py-3 font-bold">المحاضرات</th><th className="px-3 py-3 font-bold">الواجبات</th><th className="px-3 py-3 font-bold">الحالة</th></tr></thead><tbody>{rows.map((row:any)=><tr key={row.id} className="border-b border-stone-100 last:border-0"><td className="px-3 py-3 font-bold text-[#214632]">{row.name}</td><td className="px-3 py-3 tabular-nums">{row.completedLessons} / {row.totalLessons}</td><td className="px-3 py-3 tabular-nums">{row.totalQuizzes?row.completedQuizzes+" / "+row.totalQuizzes:"لا يوجد واجب مضاف"}</td><td className="px-3 py-3"><span className={"inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[10px] font-bold "+styles[row.status as keyof typeof styles]}>{row.status==="complete"?<CheckCircle2 size={12}/>:row.status==="homework"?<Clock3 size={12}/>:<XCircle size={12}/>}{labels[row.status as keyof typeof labels]}</span></td></tr>)}</tbody></table></div>:<div className="admin-empty"><Users size={26}/><b>لا يوجد طلاب مسجلون في هذه الدورة</b><p>ستظهر حالة الإنجاز هنا بعد تسجيل الطلاب.</p></div>}
   <p className="mt-4 text-[10px] leading-6 text-stone-400">يُحتسب الواجب هنا من الاختبارات المنشورة المرتبطة بالدورة؛ ويكفي إرسال المحاولة لاعتبار الواجب منجزًا، دون اشتراط النجاح في الدرجة.</p>
  </section>
 </AdminFrame>;
}
