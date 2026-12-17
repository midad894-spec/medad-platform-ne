"use client";
import Link from "next/link";
import {useState} from "react";
import {ClipboardCheck,ChevronDown,ArrowLeft,BookOpen,Clock3} from "lucide-react";
type Quiz={id:string;title:string;description?:string|null;instructions?:string|null;pass_percentage?:number|null;time_limit_minutes?:number|null;course_title?:string|null};
export default function StudentQuizLauncher({quizzes,heading="اختبارات الدورة",description="اضغط على الزر لعرض الاختبارات المتاحة وفتح الاختبار الذي تريد أداءه.",single=false}:{quizzes:Quiz[];heading?:string;description?:string;single?:boolean}){
 const [open,setOpen]=useState(false);
 if(!quizzes.length)return null;
 return <section dir="rtl" className="mt-6 overflow-hidden rounded-[24px] border border-[#e7e1d1] bg-white shadow-sm">
  <button type="button" aria-expanded={open} onClick={()=>setOpen(v=>!v)} className="flex w-full items-center justify-between gap-4 p-5 text-right transition hover:bg-[#fbfcf8] sm:p-6">
   <span className="flex min-w-0 items-center gap-3"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#e8f0ea] text-[#1d6b5c]"><ClipboardCheck size={22}/></span><span className="min-w-0"><b className="block text-base font-extrabold text-[#173d32]">{heading}</b><small className="mt-1 block text-xs leading-6 text-stone-500">{description}</small></span></span>
   <span className="flex shrink-0 items-center gap-2 rounded-xl bg-[#174832] px-4 py-3 text-xs font-extrabold text-white">{open?"إخفاء":"فتح"}<ChevronDown size={16} className={open?"rotate-180 transition-transform":"transition-transform"}/></span>
  </button>
  {open&&<div className="grid gap-3 border-t border-[#edf0e9] bg-[#fbfcf8] p-4 sm:p-5">{quizzes.map(q=><article key={q.id} className="rounded-xl border border-[#e2e8e1] bg-white p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><span className="flex items-center gap-2 text-[11px] font-bold text-[#98783d]"><BookOpen size={13}/>{q.course_title||"اختبار الدورة"}</span><h3 className="mt-2 font-extrabold text-[#214632]">{q.title}</h3>{q.description&&<p className="mt-1 text-xs leading-6 text-stone-500">{q.description}</p>}<div className="mt-2 flex flex-wrap gap-3 text-[10px] text-stone-500">{q.pass_percentage!=null&&<span>درجة النجاح: {q.pass_percentage}%</span>}<span className="inline-flex items-center gap-1"><Clock3 size={12}/>{q.time_limit_minutes?q.time_limit_minutes+" دقيقة":"دون حد زمني"}</span></div></div></div><Link href={"/quizzes/"+q.id} className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-[#1d7464] px-4 py-3 text-xs font-extrabold text-white">فتح مكان الاختبار <ArrowLeft size={15}/></Link></article>)}</div>}
 </section>;
}
