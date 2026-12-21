import Link from "next/link";
import AdminFrame from "@/components/admin-frame";
import {requireStaffPermission} from "@/lib/admin-access";
import {Users,ArrowLeft,BookOpen} from "lucide-react";

export default async function CourseProgressIndex(){
 const {db}=await requireStaffPermission("view_course_progress");
 const {data:courses,error}=await db.from("courses").select("id,title,published,starts_at,ends_at").order("created_at",{ascending:false});
 if(error)throw new Error("تعذّر تحميل الدورات لمتابعة الإنجاز: "+error.message);
 return <AdminFrame title="متابعة إنجاز الطلاب" description="اختر دورة لمراجعة إكمال المحاضرات والاختبارات وحالة كل طالب.">
  <section className="admin-panel">
   <div className="admin-panel-heading"><div><span className="section-eyebrow">متابعة تعليمية</span><h2>الدورات</h2></div><span className="admin-panel-icon"><Users size={20}/></span></div>
   {courses?.length?<div className="grid gap-3 sm:grid-cols-2">{courses.map(course=><article key={course.id} className="rounded-2xl border border-[#e4e7dc] bg-[#fffefa] p-4">
    <div className="flex items-center gap-2"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#eaf1e8] text-[#286044]"><BookOpen size={18}/></span><span className={course.published?"admin-status published":"admin-status draft"}>{course.published?"منشورة":"مسودة"}</span></div>
    <h3 className="mt-3 font-extrabold text-[#214632]">{course.title}</h3>
    <Link href={"/admin/courses/"+course.id+"/progress"} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#123d2c] px-4 py-2.5 text-xs font-bold text-white">عرض إنجاز الطلاب <ArrowLeft size={14}/></Link>
   </article>)}</div>:<div className="admin-empty"><BookOpen size={26}/><b>لا توجد دورات بعد</b></div>}
  </section>
 </AdminFrame>;
}
