"use client";
import {useMemo,useState} from "react";
import Link from "next/link";
import {ArrowLeft,CalendarDays,ClipboardCheck,Lock,Sparkles} from "lucide-react";
import {joinInitiative} from "@/app/initiatives/actions";

type Initiative={id:string;title:string;description:string|null;cover_url:string|null;status:"published"|"closed";start_date:string|null;end_date:string|null;tracking_enabled:boolean|null};
type Participation={id:string;status:string;initiatives:{id:string;title:string;start_date:string|null;end_date:string|null;tracking_enabled:boolean|null}|null};
function dateLabel(value:string|null){return value?new Intl.DateTimeFormat("ar-QA",{dateStyle:"medium",timeZone:"Asia/Qatar"}).format(new Date(value+"T12:00:00+03:00")):"تحدد لاحقًا";}
export default function StudentInitiativesExplorer({initiatives,participations}:{initiatives:Initiative[];participations:Participation[]}){
 const [scope,setScope]=useState<"all"|"mine">("all");
 const joined=new Map(participations.map(p=>[p.initiatives?.id||"",p]));
 const rows=useMemo(()=>scope==="mine"?initiatives.filter(item=>joined.has(item.id)):initiatives,[scope,initiatives,participations]);
 return <div>
  <div className="student-panel-heading"><div><span className="section-eyebrow">مساحات العمل والأثر</span><h2>المبادرات</h2><p className="mt-1 text-xs text-stone-500">استكشف المبادرات المتاحة، وتابع مشاركاتك وإنجازك اليومي.</p></div><span className="student-cert-mark"><Sparkles size={20}/></span></div>
  <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="تصفية المبادرات">
   <button type="button" role="tab" aria-selected={scope==="all"} onClick={()=>setScope("all")} className={scope==="all"?"rounded-full border border-[#174832] bg-[#174832] px-5 py-2.5 text-xs font-bold text-white":"rounded-full border border-[#dce5da] bg-white px-5 py-2.5 text-xs font-bold text-[#315b41]"}>الكل <span className="mr-1 opacity-75">({initiatives.length})</span></button>
   <button type="button" role="tab" aria-selected={scope==="mine"} onClick={()=>setScope("mine")} className={scope==="mine"?"rounded-full border border-[#174832] bg-[#174832] px-5 py-2.5 text-xs font-bold text-white":"rounded-full border border-[#dce5da] bg-white px-5 py-2.5 text-xs font-bold text-[#315b41]"}>مبادراتي <span className="mr-1 opacity-75">({initiatives.filter(x=>joined.has(x.id)).length})</span></button>
  </div>
  {rows.length?<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{rows.map(item=>{const participation=joined.get(item.id);const ended=!!item.end_date&&new Date(item.end_date+"T23:59:59+03:00").getTime()<Date.now();const canJoin=item.status==="published"&&!ended;return <article key={item.id} className="overflow-hidden rounded-2xl border border-[#dce3d8] bg-[#fffefa]">
   <div className="relative h-36 overflow-hidden bg-[#e9eee7]">{item.cover_url?<img src={item.cover_url} alt={"غلاف "+item.title} className="h-full w-full object-cover"/>:<div className="flex h-full items-center justify-center text-[#52715c]"><Sparkles size={34}/></div>}<span className="absolute bottom-2 right-2 rounded-full bg-white/95 px-3 py-1 text-[10px] font-bold text-[#315b41]">{participation?"ضمن مبادراتك":ended||item.status==="closed"?"مغلقة":"متاحة للمشاركة"}</span></div>
   <div className="p-4"><h3 className="font-extrabold text-[#203d30]">{item.title}</h3><p className="mt-2 line-clamp-2 min-h-10 text-xs leading-6 text-stone-500">{item.description||"مبادرة من مبادرات مِداد؛ تعرّف إلى تفاصيلها وآلية المشاركة."}</p><div className="mt-3 flex flex-wrap gap-3 text-[10px] text-stone-500"><span className="inline-flex items-center gap-1"><CalendarDays size={13}/>البداية: {dateLabel(item.start_date)}</span><span className="inline-flex items-center gap-1"><CalendarDays size={13}/>النهاية: {dateLabel(item.end_date)}</span></div>
   {participation?<Link href={"/initiatives/"+item.id} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#174832] px-3 py-3 text-xs font-bold text-white">{item.tracking_enabled?"متابعة المبادرة وتسجيل الورد":"فتح المبادرة"} <ArrowLeft size={15}/></Link>:canJoin?<form action={joinInitiative} className="mt-4"><input type="hidden" name="initiative_id" value={item.id}/><button className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#cbd9ca] bg-[#edf2e9] px-3 py-3 text-xs font-bold text-[#315b41]">انضم إلى المبادرة <ArrowLeft size={15}/></button></form>:<div className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-[#f1efe8] px-3 py-3 text-xs font-bold text-stone-500"><Lock size={14}/> انتهى التسجيل</div>}
   </div></article>})}</div>:<div className="student-empty compact"><CalendarDays size={25}/><b>{scope==="mine"?"لم تنضم إلى مبادرة بعد":"لا توجد مبادرات متاحة حاليًا"}</b><p>{scope==="mine"?"انتقل إلى تبويب الكل لاستكشاف المبادرات والانضمام إليها.":"ستظهر المبادرات هنا عند إتاحتها من الإدارة."}</p>{scope==="mine"&&<button type="button" onClick={()=>setScope("all")} className="mt-2 text-xs font-bold text-[#41694a]">استكشف كل المبادرات</button>}</div>}
 </div>;
}
