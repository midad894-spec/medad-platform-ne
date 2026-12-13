import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {addEnrollment,changeEnrollmentStatus} from "./actions";
import AdminFrame from "@/components/admin-frame";
import {GraduationCap,ArrowLeft} from "lucide-react";
export default async function EnrollmentAdmin(){
 const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)redirect("/login");
 const {data:p}=await db.from("profiles").select("role").eq("id",user.id).single();if(p?.role!=="admin")redirect("/dashboard");
 const [{data:students},{data:courses},{data:rows}]=await Promise.all([
  db.from("profiles").select("id,full_name").eq("role","member").order("full_name"),
  db.from("courses").select("id,title").order("title"),
  db.from("enrollments").select("id,status,created_at,user_id,student_id,profiles!enrollments_user_id_fkey(full_name),courses(title)").order("created_at",{ascending:false}).limit(300)
 ]);
 return <AdminFrame title="تسجيلات الطلاب" description="إدارة التحاق الطلاب بالدورات ومراجعة حالات التسجيل.">
  <section className="admin-panel"><div className="admin-panel-heading"><div><span className="section-eyebrow">إضافة التحاق</span><h2>تسجيل طالب في دورة</h2></div><span className="admin-panel-icon"><GraduationCap size={20}/></span></div>
   <form action={addEnrollment} className="admin-course-form"><label>الطالب<select name="student_id" required><option value="">اختر الطالب</option>{students?.map(s=><option key={s.id} value={s.id}>{s.full_name||s.id}</option>)}</select></label><label>الدورة<select name="course_id" required><option value="">اختر الدورة</option>{courses?.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></label><button type="submit">تسجيل الطالب <ArrowLeft size={16}/></button></form>
  </section>
  <section className="admin-panel mt-4"><div className="admin-panel-heading"><div><span className="section-eyebrow">متابعة الالتحاقات</span><h2>سجل التسجيلات</h2></div><span className="admin-status published">{rows?.length||0} تسجيل</span></div>
   {rows?.length?rows.map((r:any)=><article key={r.id} className="admin-course-row"><span className="admin-course-symbol"><GraduationCap size={18}/></span><div className="admin-course-info"><b>{r.profiles?.full_name||"طالب"} — {r.courses?.title||"دورة"}</b><small>{new Date(r.created_at).toLocaleDateString("ar")}</small></div><span className={r.status==="active"?"admin-status published":r.status==="completed"?"admin-status draft":"admin-status cancelled"}>{r.status==="active"?"نشط":r.status==="completed"?"مكتمل":"ملغي"}</span><form action={async(form:FormData)=>{"use server";await changeEnrollmentStatus(r.id,String(form.get("status")) as "active"|"completed"|"cancelled")}} className="admin-inline-form"><select name="status" defaultValue={r.status}><option value="active">نشط</option><option value="completed">مكتمل</option><option value="cancelled">ملغي</option></select><button>حفظ</button></form></article>):<div className="admin-empty"><GraduationCap size={27}/><b>لا توجد تسجيلات بعد</b><p>أضف التحاقًا من النموذج أعلاه.</p></div>}
  </section>
 </AdminFrame>;
}