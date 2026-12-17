"use client";

import Link from "next/link";
import {useMemo,useState} from "react";
import {BookOpen,CheckCircle2,ChevronDown,Clock3,FileText,LockKeyhole,PlayCircle,Search} from "lucide-react";

type Module={id:string;title:string;sort_order:number};
type Lesson={id:string;title:string;module_id:string|null;sort_order:number;release_at:string|null;is_preview:boolean|null};
type Props={modules:Module[];lessons:Lesson[];completedIds:string[];canAccessAll:boolean;courseId:string};

function dateLabel(value:string){
 return new Intl.DateTimeFormat("ar-QA",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Qatar"}).format(new Date(value));
}

export default function CourseLearningContent({modules,lessons,completedIds,canAccessAll,courseId}:Props){
 const [search,setSearch]=useState("");
 const completed=new Set(completedIds);
 const normalized=search.trim().toLocaleLowerCase("ar");
 const groups=useMemo(()=>{
  const rows=modules.map(module=>({id:module.id,title:module.title,lessons:lessons.filter(lesson=>lesson.module_id===module.id).sort((a,b)=>a.sort_order-b.sort_order)}));
  const ungrouped=lessons.filter(lesson=>!lesson.module_id).sort((a,b)=>a.sort_order-b.sort_order);
  if(ungrouped.length)rows.push({id:"ungrouped",title:"دروس إضافية",lessons:ungrouped});
  return rows.map(group=>({...group,lessons:group.lessons.filter(lesson=>!normalized||lesson.title.toLocaleLowerCase("ar").includes(normalized)||group.title.toLocaleLowerCase("ar").includes(normalized))})).filter(group=>group.lessons.length>0);
 },[modules,lessons,normalized]);
 const visibleCount=groups.reduce((sum,group)=>sum+group.lessons.length,0);
 return <section className="mt-8">
  <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
   <div><span className="text-[11px] font-bold tracking-wider text-[#a1844a]">خُطْوَتُكَ التَّالِيَة</span><h2 className="mt-2 text-2xl font-extrabold text-[#173d32] sm:text-3xl">محتوى الدورة</h2><p className="mt-2 text-sm leading-7 text-stone-500">اختر الوحدة، ثم افتح المحاضرة التي تريد متابعتها.</p></div>
   <label className="flex h-12 w-full items-center gap-3 rounded-2xl border border-[#e5e3d8] bg-white px-4 shadow-sm sm:max-w-xs"><Search size={17} className="shrink-0 text-[#8b9b8b]"/><input value={search} onChange={event=>setSearch(event.target.value)} placeholder="ابحث عن محاضرة..." className="w-full bg-transparent text-sm outline-none placeholder:text-stone-400"/></label>
  </div>
  <div className="mb-4 flex flex-wrap items-center gap-2 text-[11px] text-stone-500">
   <span className="rounded-full bg-white px-3 py-2 ring-1 ring-[#e8e4d8]">{lessons.length} محاضرة</span>
   <span className="rounded-full bg-[#edf3eb] px-3 py-2 font-bold text-[#47734d]">{completedIds.length} مكتملة</span>
   <span className="rounded-full bg-[#f5f0e4] px-3 py-2 font-bold text-[#927943]">{Math.max(lessons.length-completedIds.length,0)} متبقية</span>
  </div>
  {groups.length? <div className="space-y-4">{groups.map((group,index)=><details key={group.id} open={index===0||!!normalized} className="group overflow-hidden rounded-2xl border border-[#e6e2d7] bg-white shadow-[0_8px_24px_rgba(23,61,44,.04)]">
   <summary className="flex cursor-pointer list-none items-center justify-between gap-3 bg-gradient-to-l from-[#f5f6ef] to-white px-4 py-4 sm:px-6">
    <span className="flex min-w-0 items-center gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#e8eee5] text-[#376347]"><BookOpen size={20}/></span><span className="min-w-0"><b className="block truncate text-sm font-extrabold text-[#214632] sm:text-base">{group.title}</b><small className="mt-1 block text-[10px] text-stone-500">{group.lessons.length} محاضرة في هذه الوحدة</small></span></span>
    <ChevronDown size={19} className="shrink-0 text-[#7a8b7c] transition-transform group-open:rotate-180"/>
   </summary>
   <div className="divide-y divide-[#f0eee7] px-3 sm:px-5">{group.lessons.map((lesson,lessonIndex)=>{
    const done=completed.has(lesson.id);
    const releaseLocked=!!lesson.release_at&&new Date(lesson.release_at).getTime()>Date.now();
    const accessible=canAccessAll||!!lesson.is_preview;
    const locked=releaseLocked||!accessible;
    const href=`/learn/${lesson.id}`;
    return <div key={lesson.id} className="flex items-center gap-3 py-4 sm:gap-4">
     <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${done?"bg-[#e8f1e7] text-[#47734d]":locked?"bg-[#f4f0e7] text-[#a1844a]":"bg-[#edf2ec] text-[#376347]"}`}>{done?<CheckCircle2 size={19}/>:locked?<LockKeyhole size={18}/>:<PlayCircle size={19}/>}</span>
     <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><b className="text-sm font-bold leading-6 text-[#294634]">{lesson.title}</b>{lesson.is_preview&&<span className="rounded-full bg-[#f6f0df] px-2 py-1 text-[9px] font-bold text-[#927943]">معاينة</span>}</div>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-stone-400"><span>المحاضرة {lessonIndex+1}</span>{done&&<span className="font-bold text-[#47734d]">أُنجزت</span>}{releaseLocked&&<span className="inline-flex items-center gap-1 text-[#927943]"><Clock3 size={11}/> تفتح {dateLabel(lesson.release_at!)}</span>}{!canAccessAll&&!lesson.is_preview&&!releaseLocked&&<span>تتطلب الالتحاق بالدورة</span>}</div>
     </div>
     {locked?<span className="shrink-0 rounded-xl bg-[#f6f4ed] px-3 py-2 text-[10px] font-bold text-[#927943]">{releaseLocked?"مجدولة":"مقفلة"}</span>:<Link href={href} className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#174832] px-3 py-2.5 text-[10px] font-bold text-white transition hover:bg-[#245d40] sm:px-4">{done?"مراجعة":"ابدأ"}<PlayCircle size={14}/></Link>}
    </div>;
   })}</div>
  </details>)}</div>:<div className="rounded-2xl border border-dashed border-[#dddccc] bg-white px-5 py-12 text-center"><FileText className="mx-auto text-[#a1844a]" size={28}/><b className="mt-3 block text-sm text-[#294634]">{search?"لا توجد محاضرات تطابق بحثك":"سيُضاف محتوى الدورة قريبًا"}</b><p className="mt-2 text-xs text-stone-500">{search?"جرّب كلمة بحث أخرى.":"ستظهر الوحدات والمحاضرات هنا فور نشرها."}</p></div>}
  {visibleCount===0&&lessons.length>0&&search&&<p className="mt-3 text-center text-xs text-stone-500">لم نعثر على محاضرة بهذا الاسم.</p>}
 </section>;
}
