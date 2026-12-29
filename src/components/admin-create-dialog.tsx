"use client";

import {useState, type ReactNode} from "react";
import {Plus,X} from "lucide-react";

export default function AdminCreateDialog({title,description,buttonLabel="إنشاء جديد",children}:{title:string;description:string;buttonLabel?:string;children:ReactNode}){
 const [open,setOpen]=useState(false);
 return <>
  <button type="button" onClick={()=>setOpen(true)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#174b36] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#123d2c]"><Plus size={18}/>{buttonLabel}</button>
  {open&&<div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#102b20]/60 p-3 backdrop-blur-sm" onMouseDown={e=>{if(e.target===e.currentTarget)setOpen(false)}} role="presentation">
   <section role="dialog" aria-modal="true" aria-labelledby="admin-create-dialog-title" className="my-auto max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-[#e7e0cf] bg-[#fffefa] p-5 shadow-2xl sm:p-7">
    <div className="mb-5 flex items-start justify-between gap-4"><div><span className="text-xs font-bold tracking-wide text-[#9a7a3e]">إدارة مداد</span><h2 id="admin-create-dialog-title" className="mt-1 text-xl font-extrabold text-[#173d32]">{title}</h2><p className="mt-1 text-sm text-stone-500">{description}</p></div><button type="button" aria-label="إغلاق" onClick={()=>setOpen(false)} className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-stone-200 text-stone-500 hover:bg-stone-100"><X size={18}/></button></div>
    {children}
    <div className="mt-4 flex justify-end border-t border-[#eee9dc] pt-4"><button type="button" onClick={()=>setOpen(false)} className="rounded-xl border border-stone-300 bg-white px-5 py-3 text-sm font-bold text-stone-600 transition hover:bg-stone-50">إلغاء والعودة للقائمة</button></div>
   </section>
  </div>}
 </>;
}
