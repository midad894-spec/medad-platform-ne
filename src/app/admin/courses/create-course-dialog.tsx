"use client";

import {useState} from "react";
import {ArrowLeft,Plus,X} from "lucide-react";

type Props={action:(formData:FormData)=>Promise<void>};

export default function CreateCourseDialog({action}:Props){
 const [open,setOpen]=useState(false);
 const [saving,setSaving]=useState(false);
 return <>
  <button type="button" onClick={()=>setOpen(true)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#174b36] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#123d2c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#174b36]">
   <Plus size={18}/> إضافة دورة
  </button>
  {open&&<div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#102b20]/55 p-3 backdrop-blur-sm" onMouseDown={e=>{if(e.target===e.currentTarget&&!saving)setOpen(false)}} role="presentation">
   <section role="dialog" aria-modal="true" aria-labelledby="create-course-title" className="my-auto w-full max-w-2xl rounded-3xl border border-[#e7e0cf] bg-[#fffefa] p-5 shadow-2xl sm:p-7">
    <div className="mb-5 flex items-start justify-between gap-4">
     <div><span className="text-xs font-bold tracking-wide text-[#9a7a3e]">مكتبة الدورات</span><h2 id="create-course-title" className="mt-1 text-xl font-extrabold text-[#173d32]">إضافة دورة جديدة</h2><p className="mt-1 text-sm text-stone-500">أدخل البيانات الأساسية، ويمكنك استكمال المحتوى بعد الحفظ.</p></div>
     <button type="button" aria-label="إغلاق" disabled={saving} onClick={()=>setOpen(false)} className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-stone-200 text-stone-500 hover:bg-stone-100 disabled:opacity-50"><X size={18}/></button>
    </div>
    <form action={async(formData)=>{setSaving(true);try{await action(formData);setOpen(false)}finally{setSaving(false)}}} className="admin-course-form">
     <label>عنوان الدورة<input name="title" required autoFocus placeholder="مثال: مدخل إلى..." /></label>
     <label>المستوى<input name="level" placeholder="عام / مبتدئ / متقدم"/></label>
     <label>التصنيف<input name="category" placeholder="العقيدة / التزكية / الحديث / القرآن"/></label>
     <label>مدة البرنامج<input name="duration_label" placeholder="8 أسابيع / 12 محاضرة"/></label>
     <label>نوع البرنامج<select name="program_type"><option value="course">دورة</option><option value="track">مسار</option><option value="program">برنامج</option><option value="series">سلسلة</option></select></label>
     <label className="wide">صورة غلاف الدورة<input name="cover_file" type="file" accept="image/jpeg,image/png,image/webp,image/avif"/></label>
     <label>موعد بداية الدورة<input name="starts_at" type="datetime-local"/></label><label>موعد نهاية الدورة<input name="ends_at" type="datetime-local"/></label><p className="wide text-xs text-stone-500">يمكنك رفع الغلاف هنا أو تغييره لاحقًا من صفحة إدارة الدورة.</p>
     <label className="admin-check"><input type="checkbox" name="featured"/> تمييز البرنامج في الواجهة</label>
     <label className="wide">وصف الدورة<textarea name="description" placeholder="اكتب نبذة موجزة عن الدورة وأهدافها..."/></label>
     <label className="admin-check"><input type="checkbox" name="published"/> نشر الدورة بعد الحفظ</label>
     <label>من يمكنه رؤية الدورة؟<select name="visibility" defaultValue="public"><option value="public">ظاهرة للجميع</option><option value="enrolled">للمشتركين فقط</option><option value="hidden">مخفية تمامًا</option></select></label><label className="admin-check"><input type="checkbox" name="show_coming_soon"/> إظهار بطاقة «قريبًا» قبل موعد الفتح</label><label className="admin-check"><input type="checkbox" name="enrollment_open" defaultChecked/> فتح التسجيل للطلاب الجدد</label>
     <div className="wide mt-2 flex flex-col-reverse justify-end gap-2 border-t border-[#eee9dc] pt-4 sm:flex-row">
      <button type="button" disabled={saving} onClick={()=>setOpen(false)} className="rounded-xl border border-stone-300 bg-white px-5 py-3 text-sm font-bold text-stone-600 transition hover:bg-stone-50 disabled:opacity-50">إلغاء</button>
      <button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#174b36] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#123d2c] disabled:cursor-wait disabled:opacity-60">{saving?"جارٍ الحفظ...":"حفظ الدورة"} <ArrowLeft size={16}/></button>
     </div>
    </form>
   </section>
  </div>}
 </>;
}
