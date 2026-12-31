"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {ArrowLeft,ArrowRight,BookOpen,CalendarDays,GraduationCap,Pause,Play} from "lucide-react";
type Course={id:string;title:string;description:string|null;cover_url:string|null;category:string|null;starts_at:string|null;ends_at:string|null;show_coming_soon?:boolean};
export default function HomepageFeaturedCourses({courses,intervalSeconds=6}:{courses:Course[];intervalSeconds?:number}){
 const [active,setActive]=useState(0);const [paused,setPaused]=useState(false);
 useEffect(()=>{if(courses.length<2||paused)return;const timer=window.setInterval(()=>setActive(v=>(v+1)%courses.length),Math.max(3,intervalSeconds)*1000);return()=>window.clearInterval(timer)},[courses.length,intervalSeconds,paused]);
 if(!courses.length)return null;
 const course=courses[active];
 const comingSoon=!!course.show_coming_soon&&(!course.starts_at||new Date(course.starts_at).getTime()>Date.now());
 const dateLabel=course.starts_at?new Intl.DateTimeFormat("ar-QA",{dateStyle:"long",timeZone:"Asia/Qatar"}).format(new Date(course.starts_at)):null;
 return <section id="homepage-courses" className="homepage-featured-section">
  <div className="container">
   <div className="homepage-section-heading"><div><span className="section-eyebrow">مَسَارَاتٌ تَسْتَحِقُّ الاكْتِشَاف</span><h2>دوراتٌ ومساراتٌ مختارة</h2><p>تعرّف إلى البرامج المتاحة، واختر خطوتك العلمية القادمة.</p></div><Link href="/courses">جميع الدورات <ArrowLeft size={16}/></Link></div>
   <div className="homepage-course-stage homepage-course-stage-premium" dir="rtl">
    <div className="homepage-course-art">{course.cover_url?<img src={course.cover_url} alt={comingSoon?"دورة قادمة":""} className={comingSoon?"course-coming-soon-blur":""}/>:<div className="homepage-course-art-placeholder"><span>مِداد</span><BookOpen size={54}/><small>يَسْرِي بِنُورِ الْيَقِين</small></div>}<span className="homepage-course-art-shade"/><b className={`homepage-course-art-title ${comingSoon?"course-coming-soon-blur-text":""}`}>{comingSoon?"قريبًا":course.title}</b><span className="homepage-course-art-mark">مِداد · يَسْرِي بِنُورِ الْيَقِين</span></div>
    <article className="homepage-course-info">
     {comingSoon?<div className="course-coming-soon-teaser"><span className="course-coming-soon-pill">قريبًا</span><h3 className="course-coming-soon-blur-text">{course.title}</h3><p>يُفتح هذا المسار قريبًا بإذن الله.</p></div>:<><span className="homepage-course-kicker">من مسارات مِداد العلمية</span>
     <h3>{course.title}</h3><p>{course.description||"مادة نافعة من مكتبة مِداد، في مسار تعليمي منظم."}</p>
     <div className="homepage-course-meta"><span><GraduationCap size={15}/>{course.category||"دورة علمية"}</span>{dateLabel&&<span><CalendarDays size={15}/>تبدأ: {dateLabel}</span>}{course.ends_at&&<span><CalendarDays size={15}/>تنتهي: {new Intl.DateTimeFormat("ar-QA",{dateStyle:"long",timeZone:"Asia/Qatar"}).format(new Date(course.ends_at))}</span>}</div>
     <Link href={"/courses/"+course.id} className="homepage-course-link">اكتشف الدورة <ArrowLeft size={17}/></Link></>}
    </article>
   </div>
   {courses.length>1&&<div className="homepage-course-controls"><button type="button" onClick={()=>setPaused(v=>!v)} aria-label={paused?"تشغيل التقليب التلقائي":"إيقاف التقليب التلقائي"} title={paused?"تشغيل التقليب التلقائي":"إيقاف التقليب التلقائي"}>{paused?<Play size={16}/>:<Pause size={16}/>}</button><button type="button" onClick={()=>setActive(v=>(v-1+courses.length)%courses.length)} aria-label="الدورة السابقة"><ArrowRight size={20}/></button><div className="homepage-course-dots">{courses.map((c,i)=><button key={c.id} type="button" aria-label={"عرض "+c.title} aria-current={i===active} onClick={()=>setActive(i)} className={i===active?"active":""}/>)}</div><button type="button" onClick={()=>setActive(v=>(v+1)%courses.length)} aria-label="الدورة التالية"><ArrowLeft size={20}/></button></div>}
  </div>
 </section>;
}
