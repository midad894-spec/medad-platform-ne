"use client";
import Link from "next/link";
import {useMemo,useState} from "react";
import {ArrowLeft,ArrowRight,CalendarDays,Clock3} from "lucide-react";
type Item={id:string;title:string;description:string|null;item_type:string;starts_at:string;ends_at:string|null;course_id:string|null;initiative_id:string|null};
const monthNames=["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
export default function HomepageCalendar({items}:{items:Item[]}){
 const initial=new Date();const [year,setYear]=useState(initial.getFullYear());const [month,setMonth]=useState(initial.getMonth());
 const first=new Date(year,month,1);const days=new Date(year,month+1,0).getDate();const offset=(first.getDay()+6)%7;
 const grouped=useMemo(()=>{const map=new Map<string,Item[]>();for(const item of items){const d=new Date(item.starts_at);const key=d.getFullYear()+"-"+d.getMonth()+"-"+d.getDate();map.set(key,[...(map.get(key)||[]),item]);}return map},[items]);
 const [selected,setSelected]=useState(()=>initial.getFullYear()+"-"+initial.getMonth()+"-"+initial.getDate());
 const selectedItems=grouped.get(selected)||[];
 function shift(delta:number){const d=new Date(year,month+delta,1);setYear(d.getFullYear());setMonth(d.getMonth());setSelected(d.getFullYear()+"-"+d.getMonth()+"-1")}
 const typeLabel=(type:string)=>type==="course_open"?"فتح دورة":type==="course_registration_close"?"إغلاق تسجيل دورة":type==="course_close"?"ختام دورة":type==="initiative_registration_open"?"فتح تسجيل مبادرة":type==="initiative_registration_close"?"إغلاق تسجيل مبادرة":type==="initiative_open"?"بداية مبادرة":type==="initiative_close"?"ختام مبادرة":"موعد مِداد";
 return <section id="homepage-calendar" className="homepage-calendar-section"><div className="container"><div className="homepage-section-heading"><div><span className="section-eyebrow">مَوَاعِيدُ مِداد</span><h2>تقويم البرامج والمبادرات</h2><p>تابع مواعيد فتح التسجيل وبدايات الدورات والأنشطة القادمة.</p></div><Link href="/calendar">التقويم الكامل <ArrowLeft size={16}/></Link></div>
 <div className="homepage-calendar-card" dir="rtl"><div className="homepage-calendar-month"><div><span>التقويم</span><h3>{monthNames[month]} {year}</h3></div><div><button type="button" onClick={()=>shift(-1)} aria-label="الشهر السابق"><ArrowRight size={18}/></button><button type="button" onClick={()=>shift(1)} aria-label="الشهر التالي"><ArrowLeft size={18}/></button></div></div>
 <div className="homepage-calendar-grid">{["الإثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت","الأحد"].map(d=><b key={d}>{d}</b>)}{Array.from({length:offset},(_,i)=><span key={"blank"+i}/>)}{Array.from({length:days},(_,i)=>{const day=i+1,key=year+"-"+month+"-"+day,has=grouped.has(key);return <button key={key} type="button" onClick={()=>setSelected(key)} className={selected===key?"selected":""}><span>{day}</span>{has&&<i/>}</button>})}</div>
 <div className="homepage-calendar-agenda"><h4><CalendarDays size={17}/>{selected.split("-")[2]} {monthNames[month]} {year}</h4>{selectedItems.length?selectedItems.map(item=><article key={item.id}><span className="homepage-calendar-type">{typeLabel(item.item_type)}</span><div><b>{item.title}</b>{item.description&&<p>{item.description}</p>}<small><Clock3 size={13}/>{new Intl.DateTimeFormat("ar-QA",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Qatar"}).format(new Date(item.starts_at))}</small>{item.course_id&&<Link href={"/courses/"+item.course_id}>تفاصيل الدورة</Link>}{item.initiative_id&&<Link href={"/initiatives/"+item.initiative_id}>تفاصيل المبادرة</Link>}</div></article>):<p className="homepage-calendar-empty">لا توجد مواعيد مسجلة في هذا اليوم.</p>}</div></div>
 </div></section>;
}
