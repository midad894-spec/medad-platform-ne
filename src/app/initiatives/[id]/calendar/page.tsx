import Link from "next/link";
import {notFound} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {ArrowRight,ArrowLeft,CalendarDays} from "lucide-react";
function key(d:Date){return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Qatar",year:"numeric",month:"2-digit",day:"2-digit"}).format(d)}
function monthValue(d:Date){return d.getUTCFullYear()+"-"+String(d.getUTCMonth()+1).padStart(2,"0")}
export default async function InitiativeCalendar({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{month?:string}>}){
 const {id}=await params;const q=await searchParams;const valid=q.month&&/^\d{4}-\d{2}$/.test(q.month)?q.month:new Date().toISOString().slice(0,7);const [y,m]=valid.split("-").map(Number);const month=new Date(Date.UTC(y,m-1,1));const start=new Date(Date.UTC(y,m-1,1));const gridStart=new Date(Date.UTC(y,m-1,1-start.getUTCDay()));const end=new Date(Date.UTC(y,m,1));const db=await createClient();
 const {data:initiative}=await db.from("initiatives").select("id,title,description,is_visible,status,start_date,end_date,tracking_enabled,tracking_title,tracking_description").eq("id",id).maybeSingle();if(!initiative||!initiative.is_visible||!["published","closed"].includes(initiative.status))notFound();
 const {data:{user}}=await db.auth.getUser();const {data:participation}=user?await db.from("initiative_participations").select("id").eq("initiative_id",id).eq("user_id",user.id).maybeSingle():{data:null};const {data:logs}=user&&participation?await db.from("initiative_daily_logs").select("log_date,completed,quantity").eq("initiative_id",id).eq("user_id",user.id).gte("log_date",valid+"-01").lte("log_date",`${y}-${String(m).padStart(2,"0")}-${String(new Date(Date.UTC(y,m,0)).getUTCDate()).padStart(2,"0")}`):{data:[]};const logMap=new Map((logs||[]).map((log:any)=>[log.log_date,log]));const {data:events}=await db.from("events").select("id,title,description,starts_at,ends_at,initiative_event_type").eq("initiative_id",id).gte("starts_at",gridStart.toISOString()).lt("starts_at",end.toISOString()).order("starts_at");
 const rows=events||[];
 const dailyRows:any[]=[];
 if(initiative.tracking_enabled){
  const monthFirst=valid+"-01";
  const monthLast=`${y}-${String(m).padStart(2,"0")}-${String(new Date(Date.UTC(y,m,0)).getUTCDate()).padStart(2,"0")}`;
  const from=initiative.start_date&&initiative.start_date>monthFirst?initiative.start_date:monthFirst;
  const until=initiative.end_date&&initiative.end_date<monthLast?initiative.end_date:monthLast;
  if(from<=until){
   const cursor=new Date(from+"T12:00:00Z"),last=new Date(until+"T12:00:00Z");
   while(cursor<=last){
    const date=cursor.toISOString().slice(0,10);
    const log:any=logMap.get(date);const isPast=date<key(new Date());const status=log?(log.completed?"green":"red"):(participation&&isPast?"yellow":"neutral");dailyRows.push({id:"daily-"+date,title:initiative.tracking_title||"المقرر اليومي",description:initiative.tracking_description||"",date,daily:true,status,quantity:log?.quantity??null,starts_at:date+"T00:00:00+03:00"});
    cursor.setUTCDate(cursor.getUTCDate()+1);
   }
  }
 }
 const scheduleRows=[...rows,...dailyRows];
 const days=Array.from({length:42},(_,i)=>new Date(gridStart.getTime()+i*86400000+12*60*60*1000));
 const map=new Map<string,any[]>();
 for(const e of rows){const k=key(new Date(e.starts_at));map.set(k,[...(map.get(k)||[]),e]);}
 for(const e of dailyRows){map.set(e.date,[...(map.get(e.date)||[]),e]);}
 const prev=new Date(Date.UTC(y,m-2,1)),next=new Date(Date.UTC(y,m,1));const label=new Intl.DateTimeFormat("ar-QA",{month:"long",year:"numeric",timeZone:"UTC"}).format(month);const weekdays=["الأحد","الإثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
 return <main className="courses-shell min-h-screen"><header className="student-topbar"><div className="container flex h-[76px] items-center justify-between"><Link href="/" className="brand-lockup"><span className="brand-mark">م</span><span><b>مِداد</b><small>تقويم المبادرات</small></span></Link><Link href="/initiatives" className="student-admin-link">المبادرات <ArrowLeft size={15}/></Link></div></header>
 <section className="courses-hero"><div className="container"><span className="section-eyebrow">جدول خاص بالمبادرة</span><h1>{initiative.title}</h1><p>{initiative.description||"المواعيد والمهام المجدولة لهذه المبادرة."}</p><Link href={"/initiatives/"+id} className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[#e8c77f]">صفحة المبادرة <ArrowLeft size={15}/></Link></div></section>
 <section className="container courses-list-section space-y-5"><div className="student-panel"><div className="calendar-month-controls"><Link href={"/initiatives/"+id+"/calendar?month="+monthValue(prev)}><ArrowRight size={14}/> السابق</Link><h2 className="calendar-month-title">{label}</h2><Link href={"/initiatives/"+id+"/calendar?month="+monthValue(next)}>التالي <ArrowLeft size={14}/></Link></div><div className="calendar-month-grid">{weekdays.map(w=><div className="calendar-weekday" key={w}>{w}</div>)}{days.map((day,i)=>{const k=key(day);const list=map.get(k)||[];return <div key={i} className={"calendar-day"+(day.getUTCMonth()!==m-1?" is-outside":"")}><span className="calendar-day-number">{day.getUTCDate()}</span>{list.slice(0,2).map(e=><a key={e.id} href={"#initiative-event-"+e.id} className={"calendar-event-chip "+(e.status==="green"?"calendar-status-green":e.status==="red"?"calendar-status-red":e.status==="yellow"?"calendar-status-yellow":"calendar-status-neutral")}>{e.title}{e.daily&&e.quantity!==null&&e.quantity!==undefined?" · "+Number(e.quantity).toLocaleString("ar-QA")+" آية":""}</a>)}{list.length>2&&<small className="text-stone-500">+{list.length-2} أخرى</small>}</div>})}</div>{initiative.tracking_enabled&&participation&&<div className="calendar-status-legend"><span><i className="calendar-status-green"/> قمت الليل / أُنجز</span><span><i className="calendar-status-red"/> لم أقم / لم أُنجز</span><span><i className="calendar-status-yellow"/> لم يُسجّل يوم مضى</span><span><i className="calendar-status-neutral"/> يوم قادم</span></div>}</div>
 <div className="student-panel"><div className="student-panel-heading"><div><span className="section-eyebrow">المواعيد والتكليفات</span><h2>تفاصيل جدول المبادرة</h2></div><span className="student-cert-mark"><CalendarDays size={21}/></span></div>{scheduleRows.length?<div className="calendar-upcoming">{scheduleRows.map(e=><article id={"initiative-event-"+e.id} key={e.id} className="calendar-upcoming-item"><div className="calendar-date-badge">{new Date(e.starts_at).toLocaleDateString("ar-QA",{day:"numeric",month:"short",timeZone:"Asia/Qatar"})}{!e.daily&&<small>{new Date(e.starts_at).toLocaleTimeString("ar-QA",{hour:"2-digit",minute:"2-digit",timeZone:"Asia/Qatar"})}</small>}</div><div className="min-w-0"><h3 className="text-sm font-bold">{e.title}</h3>{e.description&&<p className="mt-2 text-xs leading-7 text-stone-600">{e.description}</p>}</div></article>)}</div>:<div className="courses-empty"><span><CalendarDays size={25}/></span><h2>لم تُضف مواعيد بعد</h2><p>سيظهر هنا كل موعد تضيفه الإدارة لهذه المبادرة، وسيظهر كذلك في تقويم مِداد العام.</p></div>}</div><Link href="/calendar" className="student-more">الانتقال إلى التقويم العام <ArrowLeft size={15}/></Link></section></main>
}
