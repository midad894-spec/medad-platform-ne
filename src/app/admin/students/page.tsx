import Link from "next/link";
import {requireStaffPermission} from "@/lib/admin-access";
import AdminFrame from "@/components/admin-frame";
import {Users,ArrowLeft,UserRoundSearch} from "lucide-react";
export default async function StudentsAdmin(){
 const {db,user}=await requireStaffPermission("manage_students");\n const {data:viewer}=await db.from("profiles").select("role").eq("id",user.id).maybeSingle();\n const canOpenProgress=viewer?.role==="admin";
 const {data:students}=await db.from("profiles").select("id,full_name,created_at").eq("role","member").order("created_at",{ascending:false});
 return <AdminFrame title="إدارة الطلاب" description="استعراض حسابات الطلاب وفتح الملف التعليمي لمتابعة التقدم والنتائج.">
  <section className="admin-panel">
   <div className="admin-panel-heading"><div><span className="section-eyebrow">قاعدة الطلاب</span><h2>الطلاب المسجلون</h2></div><span className="admin-panel-icon"><Users size={20}/></span></div>
   <div className="admin-count-line">إجمالي الطلاب <b>{students?.length||0}</b></div>
   {students?.length?students.map(s=><article key={s.id} className="admin-course-row">
    <span className="admin-course-symbol"><Users size={18}/></span>
    <div className="admin-course-info"><b>{s.full_name||"طالب بلا اسم"}</b><small>انضم في {new Date(s.created_at).toLocaleDateString("ar")}</small></div>
    <span className="admin-status published">حساب طالب</span>
    {canOpenProgress?<Link href={"/admin/students/"+s.id} className="inline-flex items-center gap-2 rounded-xl border border-[#cbd8ca] px-3 py-2 text-xs font-bold text-[#315e43]"><UserRoundSearch size={15}/> الملف التعليمي <ArrowLeft size={13}/></Link>:<span className="admin-id-short">{s.id.slice(0,8)}…</span> }
   </article>):<div className="admin-empty"><Users size={27}/><b>لا يوجد طلاب مسجلون حتى الآن</b><p>ستظهر الحسابات الجديدة هنا.</p></div>}
  </section>
  <div className="admin-bottom-link"><Link href="/admin/enrollments">إدارة تسجيلات الدورات <ArrowLeft size={15}/></Link></div>
 </AdminFrame>;
}
