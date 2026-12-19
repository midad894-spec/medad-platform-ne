import {requireStaffPermission} from "@/lib/admin-access";
import AdminFrame from "@/components/admin-frame";
import {saveInitiative,updateInitiative} from "./actions";
import {CalendarDays,Users,Eye,EyeOff,ClipboardCheck} from "lucide-react";
function value(v:string|null|undefined){return v||""}
function toLocal(v:string|null){return v?new Date(new Date(v).getTime()+3*60*60*1000).toISOString().slice(0,16):""}
export default async function InitiativesAdmin(){
 const {db}=await requireStaffPermission("manage_initiatives");
 const {data:rows}=await db.from("initiatives").select("id,title,description,status,is_visible,start_date,end_date,registration_opens_at,registration_closes_at,tracking_enabled,tracking_title,tracking_description,created_at,initiative_participations(count)").order("created_at",{ascending:false});
 const form=(row:any)=> <form action={async(f:FormData)=>{"use server";await updateInitiative(row.id,f)}} className="admin-course-form initiative-settings-form">
  <label>اسم المبادرة<input name="title" required defaultValue={row.title}/></label>
  <label>حالة النشر<select name="status" defaultValue={row.status}><option value="draft">مسودة</option><option value="published">منشورة</option><option value="closed">مغلقة إداريًا</option></select></label>
  <label>تاريخ البداية<input type="date" name="start_date" defaultValue={value(row.start_date)}/></label>
  <label>تاريخ النهاية<input type="date" name="end_date" defaultValue={value(row.end_date)}/></label>
  <label>فتح التسجيل<input type="datetime-local" name="registration_opens_at" defaultValue={toLocal(row.registration_opens_at)}/></label>
  <label>إغلاق التسجيل<input type="datetime-local" name="registration_closes_at" defaultValue={toLocal(row.registration_closes_at)}/></label>
  <label className="wide">الوصف<textarea name="description" defaultValue={value(row.description)}/></label>
  <label className="admin-check"><input type="checkbox" name="is_visible" defaultChecked={row.is_visible}/> إظهار المبادرة للزوار والأعضاء</label>
  <div className="wide rounded-xl border border-[#e7e2d6] bg-[#faf9f4] p-4">
   <label className="admin-check"><input type="checkbox" name="tracking_enabled" defaultChecked={row.tracking_enabled}/> تفعيل المتابعة اليومية للورد</label>
   <div className="mt-3 grid gap-3 sm:grid-cols-2"><label>اسم الورد<input name="tracking_title" defaultValue={row.tracking_title||"الورد اليومي"}/></label><label>تعليمات المتابعة<input name="tracking_description" defaultValue={row.tracking_description||"سجّل إنجاز وردك اليومي."}/></label></div>
   <p className="mt-2 text-[11px] text-stone-500">يستطيع المشارك تسجيل إنجاز واحد لكل يوم، مع إضافة ملاحظة اختيارية.</p>
  </div>
  <button type="submit">حفظ إعدادات المبادرة</button>
 </form>;
 return <AdminFrame title="المبادرات والأنشطة" description="إدارة الظهور والتسجيل والمتابعة اليومية ومواعيد المبادرات في تقويم مِداد.">
 <section className="admin-panel"><div className="admin-panel-heading"><div><span className="section-eyebrow">إطلاق نشاط جديد</span><h2>إنشاء مبادرة</h2></div><span className="admin-panel-icon"><CalendarDays size={20}/></span></div>
 <form action={saveInitiative} className="admin-course-form initiative-settings-form">
  <label>اسم المبادرة<input name="title" required placeholder="عنوان المبادرة"/></label><label>حالة النشر<select name="status"><option value="draft">مسودة</option><option value="published">منشورة</option></select></label>
  <label>تاريخ البداية<input type="date" name="start_date"/></label><label>تاريخ النهاية<input type="date" name="end_date"/></label>
  <label>فتح التسجيل<input type="datetime-local" name="registration_opens_at"/></label><label>إغلاق التسجيل<input type="datetime-local" name="registration_closes_at"/></label>
  <label className="wide">الوصف<textarea name="description" placeholder="هدف المبادرة وآلية المشاركة..."/></label>
  <label className="admin-check"><input type="checkbox" name="is_visible" defaultChecked/> إظهار المبادرة للزوار والأعضاء</label>
  <div className="wide rounded-xl border border-[#e7e2d6] bg-[#faf9f4] p-4"><label className="admin-check"><input type="checkbox" name="tracking_enabled"/> تفعيل المتابعة اليومية للورد</label><div className="mt-3 grid gap-3 sm:grid-cols-2"><label>اسم الورد<input name="tracking_title" defaultValue="الورد اليومي"/></label><label>تعليمات المتابعة<input name="tracking_description" defaultValue="سجّل إنجاز وردك اليومي."/></label></div><p className="mt-2 text-[11px] text-stone-500">متابعة يومية مستقلة لكل مشارك، مع ملاحظة اختيارية.</p></div>
  <button type="submit">حفظ المبادرة</button>
 </form></section>
 <section className="admin-panel mt-4"><div className="admin-panel-heading"><div><span className="section-eyebrow">سجل الأنشطة</span><h2>إدارة المبادرات</h2></div><span className="admin-status published">{rows?.length||0} مبادرة</span></div>
 {rows?.length?rows.map((r:any)=><details key={r.id} className="initiative-admin-card"><summary className="admin-course-row"><span className="admin-course-symbol"><CalendarDays size={18}/></span><div className="admin-course-info"><b>{r.title}</b><small>{r.start_date||"دون بداية"} · {r.end_date||"مفتوحة المدة"}</small><small className="flex items-center gap-2">{r.is_visible?<><Eye size={13}/> ظاهرة</>:<><EyeOff size={13}/> مخفية تمامًا</>}{r.tracking_enabled&&<><ClipboardCheck size={13}/> متابعة يومية</>}</small></div><span className={r.status==="published"?"admin-status published":r.status==="closed"?"admin-status cancelled":"admin-status draft"}>{r.status==="published"?"منشورة":r.status==="closed"?"مغلقة":"مسودة"}</span><span className="admin-id-short"><Users size={13}/> {r.initiative_participations?.[0]?.count||0}</span><span className="text-xs font-bold text-[#41694a]">إدارة التفاصيل⌄</span></summary><div className="border-t border-[#eee9dd] pt-4">{form(r)}</div></details>):<div className="admin-empty"><CalendarDays size={27}/><b>لا توجد مبادرات بعد</b><p>أنشئ المبادرة الأولى من النموذج أعلاه.</p></div>}
 </section></AdminFrame>
}
