import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import AdminFrame from "@/components/admin-frame";
import {createNotification,toggleNotification} from "./actions";
import {Bell,Send} from "lucide-react";
export default async function AdminNotifications(){
 const db=await createClient();
 const {data:{user}}=await db.auth.getUser();
 if(!user)redirect("/login");
 const {data:profile}=await db.from("profiles").select("role").eq("id",user.id).single();
 if(profile?.role!=="admin")redirect("/dashboard");
 const [{data:rows},{data:members}]=await Promise.all([
  db.from("notifications").select("id,title,body,recipient_id,href,kind,is_published,created_at").order("created_at",{ascending:false}).limit(100),
  db.from("profiles").select("id,full_name,role").neq("role","admin").order("full_name")
 ]);
 const memberNames=new Map((members||[]).map((m:any)=>[m.id,m.full_name||"عضو مِداد"]));
 return <AdminFrame title="مركز الإشعارات" description="أرسل تنويهًا عامًا لجميع الأعضاء أو رسالة موجهة إلى عضو محدد، وتابع حالة النشر.">
  <section className="admin-panel">
   <div className="admin-panel-heading"><div><span className="section-eyebrow">رسالة جديدة</span><h2>إنشاء إشعار</h2></div><span className="admin-panel-icon"><Bell size={20}/></span></div>
   <form action={createNotification} className="admin-course-form">
    <label className="wide">عنوان الإشعار<input name="title" required minLength={2} maxLength={180} placeholder="عنوان مختصر وواضح"/></label>
    <label className="wide">نص الإشعار<textarea name="body" required maxLength={5000} placeholder="اكتب الرسالة التي ستظهر للعضو..."/></label>
    <label>جهة الإرسال<select name="recipient_id" defaultValue=""><option value="">جميع الأعضاء</option>{(members||[]).map((m:any)=><option key={m.id} value={m.id}>{m.full_name||"عضو"} · {m.role}</option>)}</select></label>
    <label>تصنيف الإشعار<select name="kind" defaultValue="general"><option value="general">عام</option><option value="course">دورة</option><option value="certificate">شهادة</option><option value="task">مهمة</option><option value="initiative">مبادرة</option><option value="system">تنبيه إداري</option></select></label>
    <label className="wide">رابط داخلي اختياري<input name="href" dir="ltr" placeholder="/dashboard أو /courses"/></label>
    <label className="admin-check"><input type="checkbox" name="is_published"/> نشر الإشعار فور الحفظ</label>
    <button type="submit"><Send size={16}/> حفظ الإشعار</button>
   </form>
  </section>
  <section className="admin-panel mt-4">
   <div className="admin-panel-heading"><div><span className="section-eyebrow">سجل الرسائل</span><h2>الإشعارات السابقة</h2></div><span className="admin-status published">{rows?.length||0} إشعار</span></div>
   {rows?.length?rows.map((n:any)=><article key={n.id} className="admin-course-row"><span className="admin-course-symbol"><Bell size={18}/></span><div className="admin-course-info"><b>{n.title}</b><small>{n.recipient_id?("موجّه إلى: "+(memberNames.get(n.recipient_id)||"عضو")):"مرسل إلى جميع الأعضاء"}</small><small>{n.body}</small><small>{new Date(n.created_at).toLocaleDateString("ar")}</small></div><span className={n.is_published?"admin-status published":"admin-status draft"}>{n.is_published?"منشور":"مسودة"}</span><form action={async()=>{"use server";await toggleNotification(n.id,!n.is_published)}}><button className="admin-toggle-button">{n.is_published?"إيقاف النشر":"نشر الإشعار"}</button></form></article>):<div className="admin-empty"><Bell size={27}/><b>لا توجد إشعارات بعد</b><p>أنشئ أول إشعار من النموذج أعلاه.</p></div>}
  </section>
 </AdminFrame>;
}
