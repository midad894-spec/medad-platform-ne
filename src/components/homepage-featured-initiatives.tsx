"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {ArrowLeft,ArrowRight,CalendarDays,Pause,Play,Sparkles} from "lucide-react";
type Initiative={id:string;title:string;status:"published"|"closed";cover_url:string|null;start_date:string|null;end_date:string|null;registration_opens_at:string|null;registration_closes_at:string|null};
function dateLabel(value:string|null){return value?new Intl.DateTimeFormat("ar-QA",{dateStyle:"long",timeZone:"Asia/Qatar"}).format(new Date(value+"T12:00:00+03:00")):null;}
export default function HomepageFeaturedInitiatives({initiatives,intervalSeconds=6,authenticated=false}:{initiatives:Initiative[];intervalSeconds?:number;authenticated?:boolean}){
 const [active,setActive]=useState(0);const [paused,setPaused]=useState(false);
 useEffect(()=>{if(initiatives.length<2||paused)return;const timer=window.setInterval(()=>setActive(v=>(v+1)%initiatives.length),Math.max(3,intervalSeconds)*1000);return()=>window.clearInterval(timer)},[initiatives.length,intervalSeconds,paused]);
 if(!initiatives.length)return null;
 const item=initiatives[active];const href=authenticated?"/initiatives":"/register";
 return <section id="homepage-initiatives" className="homepage-featured-section homepage-initiatives-section">
  <div className="container">
   <div className="homepage-section-heading"><div><span className="section-eyebrow">مَسَاحَاتُ الْعَمَلِ وَالْأَثَر</span><h2>مبادراتٌ تستحقّ المشاركة</h2><p>تعرّف إلى المبادرات المتاحة، واجعل لعملك الصالح أثرًا متجددًا.</p></div><Link href={authenticated?"/initiatives":"/register"}>جميع المبادرات <ArrowLeft size={16}/></Link></div>
   <div className="homepage-course-stage homepage-course-stage-premium" dir="rtl">
    <div className="homepage-course-art">{item.cover_url?<img src={item.cover_url} alt={"غلاف "+item.title}/>:<div className="homepage-course-art-placeholder"><span>مِداد</span><Sparkles size={54}/><small>يَسْرِي بِنُورِ الْيَقِين</small></div>}<span className="homepage-course-art-shade"/><b className="homepage-course-art-title">{item.title}</b><span className="homepage-course-art-mark">مِداد · المبادرات</span></div>
    <article className="homepage-course-info"><span className="homepage-course-kicker">{item.status==="closed"?"مبادرة منتهية":"مبادرة متاحة للمشاركة"}</span><h3>{item.title}</h3><p>تعرّف إلى تفاصيل المبادرة وآلية المشاركة بعد إنشاء حسابك وتسجيل الدخول.</p><div className="homepage-course-meta">{item.start_date&&<span><CalendarDays size={15}/>تبدأ: {dateLabel(item.start_date)}</span>}{item.end_date&&<span><CalendarDays size={15}/>تنتهي: {dateLabel(item.end_date)}</span>}</div><Link href={href} className="homepage-course-link">{authenticated?"عرض المبادرات":"أنشئ حسابًا للتعرّف والمشاركة"} <ArrowLeft size={17}/></Link></article>
   </div>
   {initiatives.length>1&&<div className="homepage-course-controls"><button type="button" onClick={()=>setPaused(v=>!v)} aria-label={paused?"تشغيل التقليب التلقائي":"إيقاف التقليب التلقائي"} title={paused?"تشغيل التقليب التلقائي":"إيقاف التقليب التلقائي"}>{paused?<Play size={16}/>:<Pause size={16}/>}</button><button type="button" onClick={()=>setActive(v=>(v-1+initiatives.length)%initiatives.length)} aria-label="المبادرة السابقة"><ArrowRight size={20}/></button><div className="homepage-course-dots">{initiatives.map((x,i)=><button key={x.id} type="button" aria-label={"عرض "+x.title} aria-current={i===active} onClick={()=>setActive(i)} className={i===active?"active":""}/>)}</div><button type="button" onClick={()=>setActive(v=>(v+1)%initiatives.length)} aria-label="المبادرة التالية"><ArrowLeft size={20}/></button></div>}
  </div>
 </section>;
}
