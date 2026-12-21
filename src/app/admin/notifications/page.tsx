import {requireStaffPermission} from "@/lib/admin-access";
import AdminFrame from "@/components/admin-frame";
import {createNotification,editNotification,hideNotificationFromAdmin,deleteNotificationEverywhere,toggleNotification} from "./actions";
import {Bell,Send,Trash2,EyeOff,Save} from "lucide-react";
export default async function AdminNotifications(){
 const {db}=await requireStaffPermission("manage_notifications");
 const [{data:rows},{data:members}]=await Promise.all([
  db.from("notifications").select("id,title,body,recipient_id,href,kind,is_published,created_at").is("admin_hidden_at",null).order("created_at",{ascending:false}).limit(100),
  db.from("profiles").select("id,full_name,role").neq("role","admin").order("full_name")
 ]);
 const memberNames=new Map((members||[]).map((m:any)=>[m.id,m.full_name||"عضو مِداد"]));
 return <AdminFrame title="مركز المراسلات" description="أرسل رسالة عامة لجميع الأعضاء أو رسالة خاصة لعضو بعينه، وعدّل الرسائل أو احذفها.">
  <section className="admin-panel"><div className="admin-panel-heading"><div><span className="section-eyebrow">رسالة جديدة</span><h2>إنشاء رسالة</h2></div><span className="admin-panel-icon"><Bell size={20}/></span></div>
   <form action={createNotification} className="admin-course-form">
    <label className="wide">عنوان الرسالة<input name="title" required minLength={2} maxLength={180} placeholder="عنوان مختصر وواضح"/></label>
    <label className="wide">نص الرسالة<textarea name="body" required maxLength={5000} placeholder="اكتب الرسالة..."/></label>
    <label>إرسال إلى<select name="recipient_id" defaultValue=""><option value="">جميع الأعضاء</option>{(members||[]).map((m:any)=><option key={m.id} value={m.id}>{m.full_name||"عضو"} · {m.role}</option>)}</select></label>
    <label>التصنيف<select name="kind" defaultValue="general"><option value="general">عام</option><option value="course">دورة</option><option value="certificate">شهادة</option><option value="task">مهمة</option><option value="initiative">مبادرة</option><option value="system">تنبيه إداري</option></select></label>
    <label className="wide">رابط داخلي اختياري<input name="href" dir="ltr" placeholder="/dashboard أو /courses"/></label>
    <label className="admin-check"><input type="checkbox" name="is_published"/> إرسال فور الحفظ</label>
    <button type="submit"><Send size={16}/> إرسال الرسالة</button>
   </form>
  </section>
  <section className="admin-panel mt-4"><div className="admin-panel-heading"><div><span className="section-eyebrow">سجل المراسلات</span><h2>الرسائل السابقة</h2></div><span className="admin-status published">{rows?.length||0} رسالة</span></div>
   {rows?.length?rows.map((n:any)=><article key={n.id} className="admin-course-row items-start"><span className="admin-course-symbol"><Bell size={18}/></span><div className="admin-course-info min-w-0 flex-1"><b>{n.title}</b><small>{n.recipient_id?("إلى: "+(memberNames.get(n.recipient_id)||"عضو")):"رسالة عامة لجميع الأعضاء"} · {new Date(n.created_at).toLocaleString("ar")}</small><small className="whitespace-pre-wrap">{n.body}</small>
    <form action={editNotification.bind(null,n.id)} className="mt-3 grid gap-2"><input name="title" defaultValue={n.title} required maxLength={180} aria-label="عنوان الرسالة"/><textarea name="body" defaultValue={n.body} required maxLength={5000} aria-label="نص الرسالة"/><input name="href" defaultValue={n.href||""} dir="ltr" placeholder="رابط داخلي اختياري"/><button className="admin-toggle-button w-fit"><Save size={14}/> حفظ التعديل</button></form>
   </div><div className="flex flex-col gap-2"><span className={n.is_published?"admin-status published":"admin-status draft"}>{n.is_published?"مرسلة":"مسودة"}</span><form action={async()=>{"use server";await toggleNotification(n.id,!n.is_published)}}><button className="admin-toggle-button">{n.is_published?"إيقاف":"نشر"}</button></form><form action={async()=>{"use server";await hideNotificationFromAdmin(n.id)}}><button className="admin-toggle-button"><EyeOff size={13}/> حذف من عندي</button></form><form action={async()=>{"use server";await deleteNotificationEverywhere(n.id)}}><button className="admin-toggle-button text-red-700"><Trash2 size={13}/> حذف من الطرفين</button></form></div></article>):<div className="admin-empty"><Bell size={27}/><b>لا توجد رسائل بعد</b></div>}
  </section>
 </AdminFrame>;
}
