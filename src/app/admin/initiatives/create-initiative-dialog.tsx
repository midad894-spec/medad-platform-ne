"use client";
import {useState} from "react";
import {Plus,X,ArrowLeft} from "lucide-react";
type Props={action:(formData:FormData)=>Promise<void>};
export default function CreateInitiativeDialog({action}:Props){
 const [open,setOpen]=useState(false);const [saving,setSaving]=useState(false);
 return <>
  <button type="button" onClick={()=>setOpen(true)} className="inline-flex items-center gap-2 rounded-xl bg-[#174b36] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#123d2c]"><Plus size={18}/> إنشاء مبادرة</button>
  {open&&<div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#102b20]/60 p-3 backdrop-blur-sm" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget&&!saving)setOpen(false)}}>
   <section role="dialog" aria-modal="true" aria-labelledby="create-initiative-title" className="my-auto w-full max-w-3xl rounded-3xl border border-[#e7e0cf] bg-[#fffefa] p-5 shadow-2xl sm:p-7">
    <div className="mb-5 flex items-start justify-between gap-4"><div><span className="text-xs font-bold text-[#98783d]">إدارة المبادرات</span><h2 id="create-initiative-title" className="mt-1 text-xl font-extrabold text-[#173d32]">إنشاء مبادرة جديدة</h2><p className="mt-1 text-sm text-stone-500">أدخل البيانات الأساسية وإعدادات المشاركة والمتابعة.</p></div><button type="button" disabled={saving} onClick={()=>setOpen(false)} aria-label="إغلاق" className="grid h-9 w-9 place-items-center rounded-full border border-stone-200 text-stone-500"><X size={18}/></button></div>
    <form action={async data=>{setSaving(true);try{await action(data);setOpen(false)}finally{setSaving(false)}}} className="admin-course-form initiative-settings-form">
     <label>اسم المبادرة<input name="title" required placeholder="عنوان المبادرة"/></label><label>حالة النشر<select name="status" defaultValue="draft"><option value="draft">مسودة</option><option value="published">منشورة</option></select></label>
     <label>تاريخ البداية<input type="date" name="start_date"/></label><label>تاريخ النهاية<input type="date" name="end_date"/></label><label>فتح التسجيل<input type="datetime-local" name="registration_opens_at"/></label><label>إغلاق التسجيل<input type="datetime-local" name="registration_closes_at"/></label>
     <label className="wide">الوصف<textarea name="description" placeholder="هدف المبادرة وآلية المشاركة..."/></label><label className="wide">صورة غلاف المبادرة<input type="file" name="cover_file" accept="image/jpeg,image/png,image/webp,image/avif"/></label>
     <label className="admin-check"><input type="checkbox" name="is_visible" defaultChecked/> إظهار المبادرة للزوار والأعضاء</label><label className="admin-check"><input type="checkbox" name="calendar_visible" defaultChecked/> إظهار مواعيد المبادرة في التقويم العام</label>
     <div className="wide rounded-xl border border-[#e7e2d6] bg-[#faf9f4] p-4"><label className="admin-check"><input type="checkbox" name="tracking_enabled"/> تفعيل المتابعة اليومية</label><div className="mt-3 grid gap-3 sm:grid-cols-2"><label>المقرر اليومي<input name="tracking_title" defaultValue="متابعتي اليومية"/></label><label>وصف المقرر اليومي<input name="tracking_description" defaultValue="سجّل ما أنجزته اليوم."/></label><label>طريقة التسجيل<select name="tracking_mode" defaultValue="yes_no"><option value="yes_no">إنجاز / لم أنجز</option><option value="quantity">تسجيل عدد أو كمية</option><option value="both">حالة الإنجاز مع تسجيل العدد</option><option value="nightly">قيام الليل + عدد الآيات</option></select></label><label>اسم العدد<input name="tracking_quantity_label" defaultValue="عدد الآيات"/></label></div></div>
     <div className="wide mt-2 flex flex-col-reverse justify-end gap-2 border-t border-[#eee9dc] pt-4 sm:flex-row"><button type="button" disabled={saving} onClick={()=>setOpen(false)} className="rounded-xl border border-stone-300 bg-white px-5 py-3 text-sm font-bold text-stone-600">إلغاء والعودة للقائمة</button><button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#174b36] px-5 py-3 text-sm font-bold text-white disabled:opacity-60">{saving?"جارٍ الحفظ...":"حفظ المبادرة"}<ArrowLeft size={16}/></button></div>
    </form>
   </section>
  </div>}
 </>;
}