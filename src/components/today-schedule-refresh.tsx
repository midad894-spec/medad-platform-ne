"use client";
import {useEffect,useState} from "react";
import {useRouter} from "next/navigation";
import {ArrowDown,ArrowUp,SlidersHorizontal} from "lucide-react";

const sections=[
 {id:"welcome",label:"الترحيب"},
 {id:"overview",label:"ملخص الإنجاز"},
 {id:"quick-actions",label:"الاختصارات"},
 {id:"initiatives",label:"مبادراتي والمتابعة"},
 {id:"calendar",label:"التقويم"},
 {id:"reviews",label:"آراء الطلاب"},
 {id:"activities",label:"الأنشطة"},
 {id:"admin-leaderboard",label:"لوحة الصدارة"},
 {id:"points",label:"سجل النقاط"},
 {id:"tasks-projects",label:"المهام والمشروعات"},
 {id:"announcements",label:"الإعلانات والمبادرات"},
 {id:"courses-certificates",label:"الدورات والشهادات"}
];
const storageKey="medad-student-dashboard-order-v1";

export default function TodayScheduleRefresh(){
 const router=useRouter();
 const [open,setOpen]=useState(false);
 const [available,setAvailable]=useState<string[]>([]);
 const [order,setOrder]=useState(sections.map(item=>item.id));
 useEffect(()=>{
  const now=new Date();
  const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Qatar",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
  const value=(type:string)=>parts.find(p=>p.type===type)?.value||"";
  const today=value("year")+"-"+value("month")+"-"+value("day");
  const nextMidnight=new Date(new Date(today+"T00:00:00+03:00").getTime()+86400000+1500);
  const timer=window.setTimeout(()=>router.refresh(),Math.max(1000,nextMidnight.getTime()-Date.now()));
  const present=sections.filter(item=>document.querySelector('[data-dashboard-section="'+item.id+'"]'));
  setAvailable(present.map(item=>item.id));
  try{
   const saved=JSON.parse(window.localStorage.getItem(storageKey)||"[]");
   if(Array.isArray(saved)){
    const valid=saved.filter((id:string)=>present.some(item=>item.id===id));
    const next=[...valid,...present.map(item=>item.id).filter(id=>!valid.includes(id))];
    setOrder(next);
   }else setOrder(present.map(item=>item.id));
  }catch{setOrder(present.map(item=>item.id));}
  return()=>window.clearTimeout(timer);
 },[router]);
 useEffect(()=>{
  order.forEach((id,index)=>{
   const element=document.querySelector<HTMLElement>('[data-dashboard-section="'+id+'"]');
   if(element)element.style.order=String(index+1);
  });
 },[order,available]);
 function move(id:string,delta:number){
  const current=order.filter(value=>available.includes(value));
  const index=current.indexOf(id),target=index+delta;
  if(index<0||target<0||target>=current.length)return;
  [current[index],current[target]]=[current[target],current[index]];
  setOrder(current);
  try{window.localStorage.setItem(storageKey,JSON.stringify(current));}catch{}
 }
 return <div data-dashboard-order-control style={{order:0}} className="my-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e5dfd2] bg-[#fffdf8] px-4 py-3">
  <div className="flex items-center gap-2 text-xs font-bold text-[#405b48]"><SlidersHorizontal size={16}/> رتّب مساحة الطالب كما تحب</div>
  <button type="button" onClick={()=>setOpen(value=>!value)} aria-expanded={open} className="rounded-full border border-[#dce5da] bg-white px-4 py-2 text-xs font-bold text-[#41694a]">{open?"إغلاق الترتيب":"تخصيص ترتيب الأقسام"}</button>
  {open&&<div className="grid w-full gap-2 sm:grid-cols-2">{sections.filter(item=>available.includes(item.id)).map(item=>{const index=order.indexOf(item.id);return <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-[#ece8df] bg-white px-3 py-2"><span className="text-xs font-semibold text-[#405b48]">{item.label}</span><span className="flex items-center gap-1"><button type="button" disabled={index<=0} onClick={()=>move(item.id,-1)} aria-label={"تقديم "+item.label} className="grid h-8 w-8 place-items-center rounded-lg border border-[#e7e4da] text-[#526b55] disabled:opacity-30"><ArrowUp size={14}/></button><button type="button" disabled={index<0||index>=available.length-1} onClick={()=>move(item.id,1)} aria-label={"تأخير "+item.label} className="grid h-8 w-8 place-items-center rounded-lg border border-[#e7e4da] text-[#526b55] disabled:opacity-30"><ArrowDown size={14}/></button></span></div>})}</div>}
 </div>;
}
