import Link from "next/link";
import {ArrowRight,ArrowLeft,CalendarDays,BookOpen,ClipboardCheck,CalendarClock,CheckCircle2,AlertCircle,Clock3} from "lucide-react";

export type LearningCalendarItem={id:string;date:string;title:string;description?:string|null;courseTitle?:string|null;kind:"lesson"|"quiz"|"event"|"course";status?:"green"|"yellow"|"red"|"neutral";href?:string};
function monthValue(date:Date){return date.toISOString().slice(0,7)}
function key(date:Date){return date.toISOString().slice(0,10)}
function monthDate(value?:string){if(!value||!/^\d{4}-\d{2}$/.test(value))return new Date();const [y,m]=value.split("-").map(Number);return m>=1&&m<=12&&y>=2000&&y<=2100?new Date(Date.UTC(y,m-1,1)):new Date()}
const statusClass={green:"calendar-status-green",yellow:"calendar-status-yellow",red:"calendar-status-red",neutral:"calendar-status-neutral"};
const statusLabel={green:"مكتمل",yellow:"بانتظار إنجاز الواجب",red:"لم يُستكمل",neutral:"موعد"};
const kindIcon={lesson:BookOpen,quiz:ClipboardCheck,event:CalendarClock,course:CalendarDays};
export default function MonthlyLearningCalendar({items,month:monthParam,basePath,heading="تقويم الشهر",description="تابع محاضراتك ومواعيدك على مدار الشهر."}:{items:LearningCalendarItem[];month?:string;basePath:string;heading?:string;description?:string}){
 const month=monthDate(monthParam);const y=month.getUTCFullYear(),m=month.getUTCMonth();
 const first=new Date(Date.UTC(y,m,1));const gridStart=new Date(Date.UTC(y,m,1-first.getUTCDay()));
 const days=Array.from({length:42},(_,i)=>new Date(gridStart.getTime()+i*86400000));
 const visible=items.filter(item=>{const d=new Date(item.date);return d.getUTCFullYear()===y&&d.getUTCMonth()===m});
 const map=new Map<string,LearningCalendarItem[]>();for(const item of visible){const d=new Date(item.date);const k=key(new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())));map.set(k,[...(map.get(k)||[]),item]);}
 const previous=new Date(Date.UTC(y,m-1,1)),next=new Date(Date.UTC(y,m+1,1));
 const monthLabel=new Intl.DateTimeFormat("ar-QA",{month:"long",year:"numeric",timeZone:"UTC"}).format(month);
 const today=key(new Date());
 const weekdays=["الأحد","الإثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
 return <section className="student-panel monthly-learning-calendar">
  <div className="student-panel-heading"><div><span className="section-eyebrow">متابعة شهرية</span><h2>{heading}</h2><p className="mt-1 text-xs text-stone-500">{description}</p></div><span className="student-cert-mark"><CalendarDays size={21}/></span></div>
  <div className="calendar-month-controls"><Link href={basePath+"?month="+monthValue(previous)}><ArrowRight size={14}/> السابق</Link><h3 className="calendar-month-title">{monthLabel}</h3><Link href={basePath+"?month="+monthValue(next)}>التالي <ArrowLeft size={14}/></Link></div>
  <div className="calendar-month-grid learning-calendar-grid">{weekdays.map(day=><div className="calendar-weekday" key={day}>{day}</div>)}{days.map((day,index)=>{const k=key(day);const dayItems=map.get(k)||[];const outside=day.getUTCMonth()!==m;const statuses=[...new Set(dayItems.map(item=>item.status||"neutral"))];return <div key={index} className={"calendar-day learning-calendar-day"+(outside?" is-outside":"")+(k===today?" is-today":"")}><span className="calendar-day-number">{day.getUTCDate()}</span>{statuses.length>0&&<div className="calendar-status-dots">{statuses.map(status=><i key={status} className={statusClass[status as keyof typeof statusClass]} title={statusLabel[status as keyof typeof statusLabel]}/>)}</div>}{dayItems.slice(0,2).map(item=><a key={item.id} href={"#calendar-item-"+item.id} className={"calendar-event-chip "+statusClass[item.status||"neutral"]}>{item.title}</a>)}{dayItems.length>2&&<small className="text-stone-500">+{dayItems.length-2} أخرى</small>}</div>})}</div>
  <div className="calendar-status-legend"><span><i className="calendar-status-red"/> لم يُستكمل</span><span><i className="calendar-status-yellow"/> واجب ينتظر الإنجاز</span><span><i className="calendar-status-green"/> مكتمل</span></div>
  <div className="mt-6 border-t border-[#eeeae0] pt-5"><div className="flex items-center justify-between gap-2"><h3 className="font-extrabold text-[#214632]">تفاصيل {monthLabel}</h3><span className="text-[11px] text-stone-400">{visible.length} عنصر</span></div>{visible.length?<div className="mt-3 space-y-2">{visible.map(item=>{const Icon=kindIcon[item.kind];return <article id={"calendar-item-"+item.id} key={item.id} className={"calendar-detail-item "+statusClass[item.status||"neutral"]}><span className="calendar-detail-icon"><Icon size={18}/></span><div className="min-w-0 flex-1"><b>{item.title}</b>{item.courseTitle&&<small>{item.courseTitle}</small>}{item.description&&<p>{item.description}</p>}<small>{new Intl.DateTimeFormat("ar-QA",{weekday:"long",day:"numeric",month:"long",hour:"2-digit",minute:"2-digit",timeZone:"Asia/Qatar"}).format(new Date(item.date))}</small></div><span className="calendar-detail-state">{statusLabel[item.status||"neutral"]}</span></article>})}</div>:<div className="calendar-empty-month"><CalendarDays size={25}/><b>لا توجد محاضرات أو مواعيد مسجلة في هذا الشهر</b><p>التقويم ظاهر كالمعتاد، وستظهر العناصر في أيامها عند إضافتها.</p></div>}</div>
 </section>;
}
