import Link from "next/link";
import {requireStaffPermission} from "@/lib/admin-access";
import AdminFrame from "@/components/admin-frame";
import {BookOpen,ArrowLeft} from "lucide-react";
import CourseEditor from "./course-editor";
export default async function CoursesAdmin(){
 const {db}=await requireStaffPermission("manage_courses");
 const {data:courses}=await db.from("courses").select("id,title,slug,description,cover_url,category,level,duration_label,program_type,featured,enrollment_open,published,status,created_at").order("created_at",{ascending:false});
 return <AdminFrame title="إدارة الدورات" description="استعراض الدورات وإدارة محتواها التعليمي ووحداتها ودروسها ومصادرها.">
  <section className="admin-panel"><div className="admin-panel-heading"><div><span className="section-eyebrow">مكتبة البرامج</span><h2>الدورات المتاحة للإدارة</h2><p className="admin-panel-desc">أنشئ البرنامج وعدّل بياناته، ثم افتح إعداد المحتوى لبناء الوحدات والدروس والمصادر.</p></div><CourseEditor/><span className="admin-panel-icon"><BookOpen size={20}/></span></div>
   {courses?.length?courses.map(course=><article key={course.id} className="admin-course-row"><span className="admin-course-symbol"><BookOpen size={18}/></span><div className="admin-course-info"><b>{course.title}</b><small>{course.category||"دون تصنيف"} · {course.level||"مستوى عام"} · {new Date(course.created_at).toLocaleDateString("ar")}</small></div><span className={course.published?"admin-status published":"admin-status draft"}>{course.published?"منشورة":"مسودة"}</span><CourseEditor course={course}/><Link href={"/admin/courses/"+course.id} className="admin-manage-link">إعداد المحتوى <ArrowLeft size={14}/></Link></article>):<div className="admin-empty"><BookOpen size={26}/><b>لا توجد دورات بعد</b><p>يمكن للمدير العام إنشاء الدورات من لوحة الإدارة الرئيسية.</p></div>}
  </section>
 </AdminFrame>;
}
