import Link from "next/link";
import AdminFrame from "@/components/admin-frame";
import {requireStaffPermission} from "@/lib/admin-access";
import {Users,ArrowLeft,BookOpen,CalendarCheck} from "lucide-react";
export default async function CourseProgressIndex(){
 const {db}=await requireStaffPermission("view_course_progress");
 const [{data:courses,error:coursesError},{data:initiatives,error:initiativesError}]=await Promise.all([
  db.from("courses").select("id,title,published,starts_at,ends_at").order("created_at",{ascending:false}),
  db.from("initiatives").select("id,title,status,start_date,end_date").order("created_at",{ascending:false})
 ]);
 if(coursesError||initiativesError)throw new Error("تعذّر تحميل البرامج لمتابعة الإنجاز.");
 return <AdminFrame title="متابعة الطلاب والبرامج" description="متابعة موحّدة للدورات والمبادرات، مع الانتقال إلى سجل إنجاز كل برنامج.">
  <div className="mb-4 flex flex-wrap gap-2"><Link href="/admin/students" className="inline-flex items-center gap-2 rounded-xl bg-[#123d2c] px-4 py-3 text-xs font-bold text-white"><Users size={15}/> سجل جميع الطلاب <ArrowLeft size={14}/></Link></div>
  <section className="admin-panel">
   <div className="admin-panel-heading"><div><span className="section-eyebrow">مسارات التعلم</span><h2>الدورات ({courses?.length||0})</h2></div><span className="admin-panel-icon"><BookOpen size={20}/></span></div>
   {courses?.length?<div className="grid gap-3 sm:grid-cols-2">{courses.map((course:any)=><article key={course.id} className="rounded-2xl border border-[#e4e7dc] bg-[#fffefa] p-4"><div className="flex items-center justify-between gap-2"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#eaf1e8] text-[#286044]"><BookOpen size={18}/></span><span className={course.published?"admin-status published":"admin-status draft"}>{course.published?"منشورة":"مسودة"}</span></div><h3 className="mt-3 font-extrabold text-[#214632]">{course.title}</h3><Link href={"/admin/courses/"+course.id+"/progress"} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#123d2c] px-4 py-2.5 text-xs font-bold text-white">متابعة طلاب الدورة <ArrowLeft size={14}/></Link></article>)}</div>:<div className="admin-empty"><BookOpen size={26}/><b>لا توجد دورات بعد</b></div>}
  </section>
  <section className="admin-panel mt-4">
   <div className="admin-panel-heading"><div><span className="section-eyebrow">المشاركة والإنجاز</span><h2>المبادرات ({initiatives?.length||0})</h2></div><span className="admin-panel-icon"><CalendarCheck size={20}/></span></div>
   {initiatives?.length?<div className="grid gap-3 sm:grid-cols-2">{initiatives.map((initiative:any)=><article key={initiative.id} className="rounded-2xl border border-[#e4e7dc] bg-[#fffefa] p-4"><div className="flex items-center justify-between gap-2"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#f3efe2] text-[#8b713c]"><CalendarCheck size={18}/></span><span className={initiative.status==="published"?"admin-status published":"admin-status draft"}>{initiative.status==="published"?"منشورة":initiative.status==="closed"?"مغلقة":"مسودة"}</span></div><h3 className="mt-3 font-extrabold text-[#214632]">{initiative.title}</h3><p className="mt-1 text-[11px] text-stone-500">{initiative.start_date||"بلا بداية"} — {initiative.end_date||"بلا نهاية"}</p><Link href={"/admin/initiatives/"+initiative.id+"/tracking"} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#123d2c] px-4 py-2.5 text-xs font-bold text-white">متابعة المشاركين <ArrowLeft size={14}/></Link></article>)}</div>:<div className="admin-empty"><CalendarCheck size={26}/><b>لا توجد مبادرات بعد</b></div>}
  </section>
 </AdminFrame>;
}
