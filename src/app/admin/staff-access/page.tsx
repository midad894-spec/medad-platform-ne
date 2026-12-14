import {requireRootAdmin} from "@/lib/admin-access";
import {STAFF_PERMISSION_OPTIONS} from "@/lib/admin-access";
import AdminFrame from "@/components/admin-frame";
import {ShieldCheck,History,Save} from "lucide-react";
import {saveStaffPermissions} from "./actions";

export default async function StaffAccessAdmin(){
 const {db}=await requireRootAdmin();
 const [{data:members},{data:grants},{data:audit}]=await Promise.all([
  db.from("profiles").select("id,full_name,created_at").eq("role","member").order("full_name"),
  db.from("staff_permissions").select("user_id,permission_key"),
  db.from("staff_permission_audit").select("id,user_id,permission_key,action,changed_at").order("changed_at",{ascending:false}).limit(40)
 ]);
 const granted=new Map<string,Set<string>>();
 for(const item of grants||[]){if(!granted.has(item.user_id))granted.set(item.user_id,new Set());granted.get(item.user_id)!.add(item.permission_key);}
 const names=new Map((members||[]).map(m=>[m.id,m.full_name||"عضو بلا اسم"]));
 const labels=new Map(STAFF_PERMISSION_OPTIONS.map(p=>[p.key,p.label]));
 return <AdminFrame title="صلاحيات المشرفين" description="امنح كل مشرف صلاحيات محددة حسب مهامه، دون منحه صلاحية المدير العام أو إعدادات المنصة.">
  <section className="admin-panel">
   <div className="admin-panel-heading"><div><span className="section-eyebrow">تحكم دقيق</span><h2>توزيع صلاحيات الأعضاء</h2></div><span className="admin-panel-icon"><ShieldCheck size={20}/></span></div>
   <p className="admin-panel-desc">الحسابات هنا تظل بحالة «عضو» في قاعدة البيانات. الصلاحيات الممنوحة لا تسمح بإدارة المشرفين أو تغيير صلاحيات المدير العام، ويمكن سحبها في أي وقت.</p>
   {members?.length?members.map(member=>{const current=granted.get(member.id)||new Set<string>();return <form key={member.id} action={saveStaffPermissions} className="admin-panel mt-4">
    <input type="hidden" name="user_id" value={member.id}/>
    <div className="admin-panel-heading"><div><h2>{member.full_name||"عضو بلا اسم"}</h2><small className="text-xs text-stone-500">معرّف الحساب: {member.id.slice(0,8)}…</small></div><span className="admin-status draft">مشرف بصلاحيات محددة</span></div>
    <div className="grid gap-3 sm:grid-cols-2">{STAFF_PERMISSION_OPTIONS.map(permission=><label key={permission.key} className="flex items-start gap-3 rounded-xl border border-stone-200 bg-white p-3 text-sm"><input type="checkbox" name="permission_keys" value={permission.key} defaultChecked={current.has(permission.key)} className="mt-1"/><span><b>{permission.label}</b><small className="mt-1 block text-xs text-stone-500">{permission.group}</small></span></label>)}</div>
    <div className="mt-4 flex justify-end"><button className="inline-flex items-center gap-2 rounded-xl bg-medad-green px-5 py-3 text-sm font-bold text-white"><Save size={16}/> حفظ الصلاحيات</button></div>
   </form>}) : <div className="admin-empty">لا توجد حسابات أعضاء لإسناد صلاحيات إليها بعد.</div>}
  </section>
  <section className="admin-panel mt-4"><div className="admin-panel-heading"><div><span className="section-eyebrow">سجل المراجعة</span><h2>آخر تغييرات الصلاحيات</h2></div><span className="admin-panel-icon"><History size={20}/></span></div>
   {audit?.length?audit.map(entry=><article key={entry.id} className="admin-course-row"><span className="admin-course-symbol"><ShieldCheck size={17}/></span><div className="admin-course-info"><b>{names.get(entry.user_id)||"حساب عضو"}</b><small>{labels.get(entry.permission_key as any)||entry.permission_key} · {new Date(entry.changed_at).toLocaleString("ar")}</small></div><span className={entry.action==="granted"?"admin-status published":"admin-status cancelled"}>{entry.action==="granted"?"مُنحت":"سُحبت"}</span></article>):<div className="admin-empty">لم تُسجّل تغييرات على الصلاحيات بعد.</div>}
  </section>
 </AdminFrame>;
}
