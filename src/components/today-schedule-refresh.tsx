"use client";
import {useEffect} from "react";
import {useRouter} from "next/navigation";
export default function TodayScheduleRefresh(){
 const router=useRouter();
 useEffect(()=>{
  const now=new Date();
  const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Qatar",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
  const value=(type:string)=>parts.find(p=>p.type===type)?.value||"";
  const today=value("year")+"-"+value("month")+"-"+value("day");
  const nextMidnight=new Date(new Date(today+"T00:00:00+03:00").getTime()+86400000+1500);
  const delay=Math.max(1000,nextMidnight.getTime()-Date.now());
  const timer=window.setTimeout(()=>router.refresh(),delay);
  return()=>window.clearTimeout(timer);
 },[router]);
 return null;
}
