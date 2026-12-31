import {requireStaffPermission} from "@/lib/admin-access";
import AdminFrame from "@/components/admin-frame";
import {saveInitiative,updateInitiative,addInitiativeScheduleEvent,deleteInitiativeScheduleEvent} from "./actions";
import {CalendarDays,Users,Eye,EyeOff,ClipboardCheck} from "lucide-react";
import AdminCreateDialog from "@/components/admin-create-dialog";
function value(v:string|null|undefined){return v||""}
function toLocal(v:string|null){return v?new Date(new Date(v).getTime()+3*60*60*1000).toISOString().slice(0,16):""}
export default async function InitiativesAdmin(){
 const {db}=await requireStaffPermission("manage_initiatives");
 const {data:rows}=await db.from("initiatives").select("id,title,description,cover_url,status,is_visible,calendar_visible,start_date,end_date,registration_opens_at,registration_closes_at,tracking_enabled,tracking_title,tracking_description,tracking_mode,tracking_quantity_label,created_at,initiative_participations(count),events(id,title,starts_at,initiative_event_type)").order("created_at",{ascending:false});
 const createForm = <form action={saveInitiative} className="admin-course-form initiative-settings-form">
  <label>اسم المبادرة<input name="title" required placeholder="عنوان المبادرة"/></label>
  <label>حالة النشر<select name="status" defaultValue="draft"><option value="draft">مسودة</option><option value="published">منشورة</option></select></label>
  <label>تاريخ البداية<input type="date" name="start_date"/></label><label>تاريخ النهاية<input type="date" name="end_date"/></label>
  <label>فتح التسجيل<input type="datetime-local" name="registration_opens_at"/></label><label>إغلاق التسجيل<input type="datetime-local" name="registration_closes_at"/></label>
  <label className="wide">الوصف<textarea name="description" placeholder="هدف المبادرة وآلية المشاركة..."/></label>
  <label className="wide">صورة غلاف المبادرة<input type="file" name="cover_file" accept="image/jpeg,image/png,image/webp,image/avif"/></label>
  <label className="admin-check"><input type="checkbox" name="is_visible" defaultChecked/> إظهار المبادرة للزوار والأعضاء</label>
  <label className="admin-check"><input type="checkbox" name="calendar_visible" defaultChecked/> إظهار مواعيد المبادرة في التقويم العام</label>
  <div className="wide rounded-2xl border border-[#dfe7dc] bg-[#f7faf5] p-4">
   <div className="mb-3"><b className="text-sm text-[#214631]">إعداد المقرر والمتابعة</b><p className="mt-1 text-xs leading-6 text-stone-500">يمكنك تفعيل متابعة يومية وتحديد طريقة تسجيل الإنجاز قبل نشر المبادرة.</p></div>
   <label className="admin-check"><input type="checkbox" name="tracking_enabled"/> تفعيل المتابعة اليومية</label>
   <div className="mt-3 grid gap-3 sm:grid-cols-2">
    <label>اسم المقرر اليومي<input name="tracking_title" defaultValue="متابعتي اليومية"/></label>
    <label>وصف المقرر<input name="tracking_description" defaultValue="سجّل إنجازك اليومي."/></label>
    <label>طريقة تسجيل الإنجاز<select name="tracking_mode" defaultValue="yes_no"><option value="yes_no">إنجاز / لم أنجز</option><option value="quantity">عدد أو كمية</option><option value="both">حالة الإنجاز مع العدد</option><option value="nightly">قيام الليل وعدد الآيات – عن المضاجع</option></select></label>
    <label>اسم العدد<input name="tracking_quantity_label" defaultValue="عدد الآيات" placeholder="مثل: عدد الآيات أو الركعات"/></label>
   </div>
   <p className="mt-2 text-[11px] leading-6 text-stone-500">في وضع «عن المضاجع» يظهر للمشارك إقرار القيام، وأزرار ١٠ و١٠٠ و١٠٠٠ آية، وحقل للعدد المخصص.</p>
  </div>
  <div className="wide flex justify-end border-t border-[#eee9dc] pt-4"><button type="submit" className="rounded-xl bg-[#174b36] px-6 py-3 text-sm font-bold text-white hover:bg-[#123d2c]">حفظ المبادرة</button></div>
 </form>;
 const form=(row:any)=> <form action={async(f:FormData)=>{"use server";await updateInitiative(row.id,f)}} className="admin-course-form initiative-settings-form">
  <label>اسم المبادرة<input name="title" required defaultValue={row.title}/></label>
  <label>حالة النشر<select name="status" defaultValue={row.status}><option value="draft">مسودة</option><option value="published">منشورة</option><option value="closed">مغلقة إداريًا</option></select></label>
  <label>تاريخ البداية<input type="date" name="start_date" defaultValue={value(row.start_date)}/></label>
  <label>تاريخ النهاية<input type="date" name="end_date" defaultValue={value(row.end_date)}/></label>
  <label>فتح التسجيل<input type="datetime-local" name="registration_opens_at" defaultValue={toLocal(row.registration_opens_at)}/></label>
  <label>إغلاق التسجيل<input type="datetime-local" name="registration_closes_at" defaultValue={toLocal(row.registration_closes_at)}/></label>
  <label className="wide">الوصف<textarea name="description" defaultValue={value(row.description)}/></label>
  <label className="wide">تغيير صورة غلاف المبادرة<input type="file" name="cover_file" accept="image/jpeg,image/png,image/webp,image/avif"/></label>
  {row.cover_url&&<div className="wide"><img src={row.cover_url} alt="" className="h-28 w-48 rounded-xl object-cover"/></div>}
  <label className="admin-check"><input type="checkbox" name="is_visible" defaultChecked={row.is_visible}/> إظهار المبادرة للزوار والأعضاء</label>
  <label className="admin-check"><input type="checkbox" name="calendar_visible" defaultChecked={row.calendar_visible!==false}/> إظهار مواعيد المبادرة في التقويم العام</label>
  <div className="wide rounded-xl border border-[#e7e2d6] bg-[#faf9f4] p-4">
   <label className="admin-check"><input type="checkbox" name="tracking_enabled" defaultChecked={row.tracking_enabled}/> تفعيل المتابعة اليومية</label>
   <div className="mt-3 grid gap-3 sm:grid-cols-2"><label>المقرر اليومي<input name="tracking_title" defaultValue={row.tracking_title||"متابعتي اليومية"}/></label><label>وصف المقرر اليومي<input name="tracking_description" defaultValue={row.tracking_description||"سجّل ما أنجزته اليوم."}/></label><label>طريقة التسجيل<select name="tracking_mode" defaultValue={row.tracking_mode||"yes_no"}><option value="yes_no">إنجاز / لم أنجز (نعم أو لا)</option><option value="quantity">تسجيل عدد أو كمية</option><option value="both">حالة الإنجاز مع تسجيل العدد</option><option value="nightly">قيام الليل + عدد الآيات (عن المضاجع)</option></select></label><label>اسم العدد (عند استخدامه)<input name="tracking_quantity_label" defaultValue={row.tracking_quantity_label||"عدد الآيات"} placeholder="مثال: عدد الركعات أو الآيات"/></label></div>
   <p className="mt-2 text-[11px] text-stone-500">يظهر هذا المقرر تلقائيًا كل يوم بين تاريخي البداية والنهاية، دون إضافة موعد أو مقرر منفصل لكل يوم. وفي وضع «قيام الليل» يقرّ المشارك كل ليلة بقيامه أو عدمه، ويختار ١٠ أو ١٠٠ أو ١٠٠٠ آية أو يكتب العدد بنفسه. تُحفظ كل ليلة منفصلة في السجل.</p>
  </div>
  <div className="wide mt-2 flex flex-wrap justify-end gap-2 border-t border-[#eee9dc] pt-4"><button type="reset" className="rounded-xl border border-stone-300 bg-white px-5 py-3 text-sm font-bold text-stone-600 hover:bg-stone-50">إلغاء التعديلات</button><button type="submit">حفظ إعدادات المبادرة</button></div>
 </form>;
 return <AdminFrame title="المبادرات والأنشطة" description="إنشاء المبادرات وإدارة أغلفتها وتسجيلها ومواعيدها وتقويمها من موضع واحد.">
 <section className="admin-panel"><div className="admin-panel-heading"><div><span className="section-eyebrow">إطلاق نشاط جديد</span><h2>إنشاء مبادرة</h2><p className="mt-2 text-sm text-stone-500">افتح نموذج الإنشاء عند الحاجة، وأغلقه دون حفظ للعودة إلى قائمة المبادرات.</p></div><AdminCreateDialog title="إنشاء مبادرة جديدة" description="أدخل بيانات المبادرة الأساسية ثم احفظها لإضافتها إلى القائمة." buttonLabel="إنشاء مبادرة">{createForm}</AdminCreateDialog></div></section>
 <section className="admin-panel mt-4"><div className="admin-panel-heading"><div><span className="section-eyebrow">سجل الأنشطة</span><h2>إدارة المبادرات</h2></div><span className="admin-status published">{rows?.length||0} مبادرة</span></div>
 {rows?.length?rows.map((r:any)=><details key={r.id} className="initiative-admin-card"><summary className="admin-course-row"><span className="admin-course-symbol"><CalendarDays size={18}/></span><div className="admin-course-info"><b>{r.title}</b><small>{r.start_date||"دون بداية"} · {r.end_date||"مفتوحة المدة"}</small><small className="flex items-center gap-2">{r.is_visible?<><Eye size={13}/> ظاهرة</>:<><EyeOff size={13}/> مخفية تمامًا</>}{r.tracking_enabled&&<><ClipboardCheck size={13}/> متابعة يومية</>}</small></div><span className={r.status==="published"?"admin-status published":r.status==="closed"?"admin-status cancelled":"admin-status draft"}>{r.status==="published"?"منشورة":r.status==="closed"?"مغلقة":"مسودة"}</span><span className="admin-id-short"><Users size={13}/> {r.initiative_participations?.[0]?.count||0}</span><span className="text-xs font-bold text-[#41694a]">إدارة التفاصيل⌄</span></summary><div className="border-t border-[#eee9dd] pt-4"><div className="mb-3 flex flex-wrap gap-3"><a href={"/admin/initiatives/"+r.id+"/tracking"} className="student-more rounded-lg border border-[#dce5da] bg-white px-3 py-2">متابعة إنجاز المشاركين</a>{r.tracking_mode==="nightly"&&<a href={"/admin/initiatives/"+r.id+"/layout"} className="student-more rounded-lg border border-[#d6c58f] bg-[#fffaf0] px-3 py-2 font-bold text-[#765b25]">إدارة عن المضاجع · ترتيب الصفحة</a>}<a href={"/initiatives/"+r.id+"/calendar"} target="_blank" rel="noreferrer" className="student-more rounded-lg border border-[#dce5da] bg-white px-3 py-2">تقويم المبادرة</a></div>{form(r)}
 <section className="mt-5 rounded-xl border border-[#e8e4d8] bg-[#faf9f4] p-4"><div className="mb-3 flex items-center justify-between"><b className="text-sm text-[#214631]">جدول المبادرة ومواعيدها</b><a href={"/initiatives/"+r.id+"/calendar"} target="_blank" rel="noreferrer" className="text-xs font-bold text-[#41694a]">عرض تقويم المبادرة</a></div>
 <form action={async(f:FormData)=>{"use server";await addInitiativeScheduleEvent(r.id,f)}} className="grid gap-3 sm:grid-cols-2">
 <label>عنوان الموعد<input name="event_title" required placeholder="مثال: تسليم الورد الأول"/></label>
 <label>تاريخ ووقت الموعد<input type="datetime-local" name="event_starts_at" required/></label>
 <label>نهاية الموعد (اختياري)<input type="datetime-local" name="event_ends_at"/></label>
 <label>تفاصيل الموعد<input name="event_description" placeholder="وصف مختصر للموعد"/></label>
 <button type="submit">إضافة إلى جدول المبادرة</button></form>
 {(r.events||[]).filter((e:any)=>!e.initiative_event_type).map((e:any)=><div key={e.id} className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-[#e8e4d8] bg-white p-3"><span className="min-w-0"><b className="block text-xs">{e.title}</b><small className="text-[10px] text-stone-500">{new Date(e.starts_at).toLocaleString("ar-QA",{timeZone:"Asia/Qatar"})}</small></span><form action={async()=>{"use server";await deleteInitiativeScheduleEvent(r.id,e.id)}}><button className="text-xs font-bold text-red-700">حذف</button></form></div>)}
 </section></div></details>):<div className="admin-empty"><CalendarDays size={27}/><b>لا توجد مبادرات بعد</b><p>أنشئ المبادرة الأولى من النموذج أعلاه.</p></div>}
 </section></AdminFrame>
}
