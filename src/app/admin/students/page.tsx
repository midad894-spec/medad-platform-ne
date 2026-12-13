import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import AdminFrame from "@/components/admin-frame";
import {Users,ArrowLeft} from "lucide-react";
export default async function StudentsAdmin(){
 const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)redirect("/login");
 const {data:p}=await db.from("profiles").select("role").eq("id",user.id).single();if(p?.role!=="admin")redirect("/dashboard");
 const {data:students}=await db.from("profiles").select("id,full_name,created_at").eq("role","student").order("created_at",{ascending:false});
 return <AdminFrame title="إدارة الطلاب" description="استعراض حسابات الطلاب ومتابعة انضمامهم إلى المنصة."><section className="admin-panel"><div className="admin-panel-heading"><div><span className="section-eyebrow">قاعدة الطلاب</span><h2>الطلاب المسجلون</h2></div><span className="admin-panel-icon"><Users size={20}/></span></div><div className="admin-count-line">إجمالي الطلاب <b>{students?.length||0}</b></div>{students?.length?students.map(s=><article key={s.id} className="admin-course-row"><span className="admin-course-symbol"><Users size={18}/></span><div className="admin-course-info"><b>{s.full_name||"طالب بلا اسم"}</b><small>انضم في {new Date(s.created_at).toLocaleDateString("ar")}</small></div><span className="admin-status published">حساب طالب</span><span className="admin-id-short">{s.id.slice(0,8)}…</span></article>):<div className="admin-empty"><Users size={27}/><b>لا يوجد طلاب مسجلون حتى الآن</b><p>ستظهر الحسابات الجديدة هنا.</p></div>}</section><div className="admin-bottom-link"><Link href="/admin/enrollments">إدارة تسجيلات الدورات <ArrowLeft size={15}/></Link></div></AdminFrame>;
}