"use client";
import {useState,useTransition,FormEvent} from "react";
import {useRouter} from "next/navigation";
import {saveCourse} from "./actions";
import {Plus,Pencil,Save,X,Loader2} from "lucide-react";

export default function CourseEditor({course=null}:{course?:any|null}){
 const [open,setOpen]=useState(false);
 const [error,setError]=useState("");
 const [pending,startTransition]=useTransition();
 const editing=!!course;
 function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  const form=new FormData(event.currentTarget);
  setError("");
  startTransition(async()=>{
   try{await saveCourse(course?.id??null,form);setOpen(false);useRouterRefresh();}
   catch(e){setError(e instanceof Error?e.message:"تعذّر حفظ بيانات الدورة.");}
  });
 }
 const router=useRouter();
 function useRouterRefresh(){router.refresh();}
 return <>
  <button type="button" onClick={()=>setOpen(true)} className={editing?"inline-flex items-center gap-2 rounded-xl border border-[#cbd8ca] bg-white px-3 py-2 text-xs font-bold text-[#315e43] hover:bg-[#f4f7f1]":"inline-flex items-center gap-2 rounded-xl bg-[#174832] px-4 py-3 text-sm font-bold text-white hover:bg-[#123d2c]"}>
   {editing?<Pencil size={15}/>:<Plus size={17}/>} {editing?"تعديل بيانات الدورة":"إضافة دورة جديدة"}
  </button>
  {open&&<div className="fixed inset-0 z-[80] overflow-y-auto bg-[#102b22]/60 p-3 backdrop-blur-sm" dir="rtl">
   <div className="mx-auto my-5 max-w-3xl rounded-3xl border border-[#e7e1d3] bg-[#fffefa] p-5 shadow-2xl sm:p-7">
    <div className="mb-6 flex items-center justify-between gap-3"><div><span className="text-xs font-bold tracking-wide text-[#a17d37]">إعداد البرنامج التعليمي</span><h2 className="mt-2 text-2xl font-bold text-[#183d2d]">{editing?"تعديل بيانات الدورة":"إضافة دورة جديدة"}</h2><p className="mt-1 text-xs text-stone-500">أدخل البيانات الأساسية ثم احفظ كمسودة أو انشر الدورة.</p></div><button type="button" onClick={()=>setOpen(false)} className="rounded-xl border border-stone-200 p-2 text-stone-500"><X size={18}/></button></div>
    <form onSubmit={submit} className="grid gap-4">
     <div className="grid gap-4 sm:grid-cols-2">
      <label className="text-xs font-bold text-stone-600">عنوان الدورة<input name="title" required defaultValue={course?.title||""} placeholder="مثال: مدخل إلى..." className="mt-2 w-full rounded-xl border border-stone-200 bg-white p-3 text-sm font-normal text-stone-800"/></label>
      <label className="text-xs font-bold text-stone-600">الرابط المختصر<input name="slug" defaultValue={course?.slug||""} placeholder="يُترك فارغًا إن لم تحتج رابطًا مخصصًا" className="mt-2 w-full rounded-xl border border-stone-200 bg-white p-3 text-sm font-normal text-stone-800" dir="ltr"/></label>
      <label className="text-xs font-bold text-stone-600">المستوى<input name="level" defaultValue={course?.level||"عام"} placeholder="عام / مبتدئ / متقدم" className="mt-2 w-full rounded-xl border border-stone-200 bg-white p-3 text-sm font-normal text-stone-800"/></label>
      <label className="text-xs font-bold text-stone-600">التصنيف<input name="category" defaultValue={course?.category||"عام"} placeholder="العقيدة / التزكية / الحديث / القرآن" className="mt-2 w-full rounded-xl border border-stone-200 bg-white p-3 text-sm font-normal text-stone-800"/></label>
      <label className="text-xs font-bold text-stone-600">مدة البرنامج<input name="duration_label" defaultValue={course?.duration_label||""} placeholder="8 أسابيع / 12 محاضرة" className="mt-2 w-full rounded-xl border border-stone-200 bg-white p-3 text-sm font-normal text-stone-800"/></label>
      <label className="text-xs font-bold text-stone-600">نوع البرنامج<select name="program_type" defaultValue={course?.program_type||"course"} className="mt-2 w-full rounded-xl border border-stone-200 bg-white p-3 text-sm font-normal text-stone-800"><option value="course">دورة</option><option value="track">مسار</option><option value="program">برنامج</option><option value="series">سلسلة</option></select></label>
     </div>
     <label className="text-xs font-bold text-stone-600">رابط صورة الغلاف<input name="cover_url" type="url" dir="ltr" defaultValue={course?.cover_url||""} placeholder="https://..." className="mt-2 w-full rounded-xl border border-stone-200 bg-white p-3 text-sm font-normal text-stone-800"/></label>
     <label className="text-xs font-bold text-stone-600">وصف الدورة<textarea name="description" rows={4} defaultValue={course?.description||""} placeholder="اكتب نبذة موجزة عن الدورة وأهدافها..." className="mt-2 w-full rounded-xl border border-stone-200 bg-white p-3 text-sm font-normal leading-7 text-stone-800"/></label>
     <div className="grid gap-3 rounded-2xl bg-[#f4f3ec] p-4 sm:grid-cols-2">
      <label className="flex items-center gap-2 text-sm text-stone-700"><input type="checkbox" name="featured" defaultChecked={!!course?.featured} className="accent-[#174832]"/> تمييز البرنامج في الواجهة</label>
      <label className="flex items-center gap-2 text-sm text-stone-700"><input type="checkbox" name="enrollment_open" defaultChecked={course?course.enrollment_open!==false:true} className="accent-[#174832]"/> فتح التسجيل</label>
      <label className="flex items-center gap-2 text-sm font-bold text-[#24563b] sm:col-span-2"><input type="checkbox" name="published" defaultChecked={!!course?.published} className="accent-[#174832]"/> نشر الدورة وإتاحتها للطلاب</label>
     </div>
     {error&&<p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
     <div className="flex flex-wrap justify-end gap-2 border-t border-stone-200 pt-4"><button type="button" onClick={()=>setOpen(false)} className="rounded-xl border border-stone-200 px-4 py-3 text-sm">إلغاء</button><button disabled={pending} className="inline-flex items-center gap-2 rounded-xl bg-[#174832] px-5 py-3 text-sm font-bold text-white disabled:opacity-60">{pending?<Loader2 className="animate-spin" size={16}/>:<Save size={16}/>} {editing?"حفظ التعديلات":"حفظ الدورة"}</button></div>
    </form>
   </div>
  </div>}
 </>;
}
