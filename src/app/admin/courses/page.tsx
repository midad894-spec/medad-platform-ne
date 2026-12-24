import Link from "next/link";
import {requireStaffPermission} from "@/lib/admin-access";
import AdminFrame from "@/components/admin-frame";
import {createCourse} from "../actions";
import CreateCourseDialog from "./create-course-dialog";
import {BookOpen,ArrowLeft,ClipboardCheck,GraduationCap} from "lucide-react";
export default async function CoursesAdmin(){
 const {db}=await requireStaffPermission("manage_courses");
 const {data:courses}=await db.from("courses").select("id,title,category,level,published,status,created_at,cover_url").order("created_at",{ascending:false});
 return <AdminFrame title="الدورات" description="اختر الدورة المطلوبة وانتقل مباشرة إلى إدارة محتواها ووحداتها ودروسها.">
  <section className="admin-panel">
   <div className="admin-panel-heading"><div><span className="section-eyebrow">مكتبة البرامج</span><h2>كل الدورات</h2><p className="mt-2 text-sm text-stone-500">كل بطاقة تمثل دورة مستقلة، وزرها يفتح إدارة المحتوى الخاصة بها.</p></div><CreateCourseDialog action={createCourse}/></div>
   {courses?.length?<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{courses.map(course=><article key={course.id} className="rounded-2xl border border-[#e2e8e1] bg-[#fffefa] p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
    <div className="mb-4 overflow-hidden rounded-xl bg-[#edf1e9]">{course.cover_url?<img src={course.cover_url} alt="" className="h-36 w-full object-cover"/>:<div className="grid h-28 place-items-center text-[#54725d]"><GraduationCap size={34}/></div>}</div>{!course.cover_url&&<Link href={"/admin/courses/"+course.id+"#course-settings"} className="mb-3 inline-flex text-xs font-bold text-[#8b6d35] underline underline-offset-4">إضافة صورة غلاف لهذه الدورة</Link>}<div className="flex items-start justify-between gap-3"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#e8f0ea] text-[#1d6b5c]"><GraduationCap size={23}/></span><span className={course.published?"admin-status published":"admin-status draft"}>{course.published?"منشورة":"مسودة"}</span></div>
    <h3 className="mt-4 text-lg font-extrabold leading-8 text-[#173d32]">{course.title}</h3>
    <p className="mt-1 text-xs text-[#75847a]">{course.category||"دون تصنيف"} · {course.level||"مستوى عام"}</p>
    <p className="mt-3 text-[11px] text-stone-400">أُضيفت: {new Date(course.created_at).toLocaleDateString("ar-QA")}</p>
    <Link href={"/admin/courses/"+course.id} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#1d7464] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#155b4f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d7464]">إدارة محتوى الدورة <ArrowLeft size={16}/></Link>
   </article>)}</div>:<div className="admin-empty"><BookOpen size={26}/><b>لا توجد دورات بعد</b><p>اضغط على «إضافة دورة» لإنشاء أول دورة، وستظهر هنا بعد الحفظ.</p></div>}
  </section>
  <section className="mt-5 rounded-2xl border border-[#e6e1d4] bg-[#f8f5eb] p-5"><div className="flex items-center gap-3"><ClipboardCheck className="text-[#98783d]"/><div><b>الاختبارات في قسم مستقل</b><p className="mt-1 text-sm text-stone-600">أنشئ اختبارًا واربطه بأي دورة من صفحة الاختبارات.</p></div></div><Link href="/admin/quizzes" className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#d8c99e] bg-white px-4 py-2.5 text-sm font-bold text-[#755c2d]">الانتقال إلى الاختبارات <ArrowLeft size={15}/></Link></section>
 </AdminFrame>;
}
