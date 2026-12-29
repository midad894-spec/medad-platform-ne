"use client";
import {useEffect,useMemo,useState,type FormEvent} from "react";
import {CheckCircle2,MoonStar,Sparkles,LoaderCircle} from "lucide-react";
import {saveDailyLog} from "@/app/initiatives/[id]/actions";

const presets=[10,100,1000];
type DailyLog={log_date:string;completed:boolean;quantity:number|null;note:string|null};
function normalizeDigits(value:string){return value.replace(/[٠-٩]/g,d=>String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[۰-۹]/g,d=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[^0-9]/g,"");}
function localNightDate(date:Date,timeZone:string){
 const parts=new Intl.DateTimeFormat("en-CA",{timeZone,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",hourCycle:"h23"}).formatToParts(date);
 const get=(type:string)=>parts.find(part=>part.type===type)?.value||"";
 const y=Number(get("year")),m=Number(get("month")),d=Number(get("day")),h=Number(get("hour"));
 return new Date(Date.UTC(y,m-1,d-(h<17?1:0))).toISOString().slice(0,10);
}
function same(a:{completed:boolean|null;quantity:string;note:string},b:{completed:boolean|null;quantity:string;note:string}){return a.completed===b.completed&&a.quantity===b.quantity&&a.note===b.note;}
export default function NightlyCheckin({initiativeId,initialLogs,startDate,endDate}:{initiativeId:string;initialLogs:DailyLog[];startDate:string|null;endDate:string|null}){
 const timeZone=useMemo(()=>Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC",[]);
 const [now,setNow]=useState(()=>new Date());
 const nightDate=localNightDate(now,timeZone);
 const savedLog=initialLogs.find(log=>log.log_date===nightDate)||null;
 const [baseline,setBaseline]=useState<{completed:boolean|null;quantity:string;note:string}|null>(()=>savedLog?{completed:savedLog.completed,quantity:savedLog.quantity===null?"":String(savedLog.quantity),note:savedLog.note||""}:null);
 const [completed,setCompleted]=useState<boolean|null>(()=>savedLog?.completed??null);
 const [quantity,setQuantity]=useState(()=>savedLog?.quantity===null||savedLog?.quantity===undefined?"":String(savedLog.quantity));
 const [note,setNote]=useState(()=>savedLog?.note||"");
 const [saving,setSaving]=useState(false);
 const [toast,setToast]=useState<{message:string;error:boolean}|null>(null);
 useEffect(()=>{const timer=window.setInterval(()=>setNow(new Date()),15000);return()=>window.clearInterval(timer);},[]);
 useEffect(()=>{
  const log=initialLogs.find(item=>item.log_date===nightDate)||null;
  const next=log?{completed:log.completed,quantity:log.quantity===null?"":String(log.quantity),note:log.note||""}:null;
  setBaseline(next);setCompleted(next?.completed??null);setQuantity(next?.quantity??"");setNote(next?.note??"");setToast(null);
 },[nightDate,initialLogs]);
 useEffect(()=>{if(!toast)return;const timer=window.setTimeout(()=>setToast(null),3200);return()=>window.clearTimeout(timer);},[toast]);
 const current={completed,quantity,note};
 const withinDates=(!startDate||nightDate>=startDate)&&(!endDate||nightDate<=endDate);
 const unchanged=!!baseline&&same(current,baseline);
 const dirty=!!baseline&&!unchanged;
 const canSave=withinDates&&completed!==null&&(!completed||!!quantity&&Number(quantity)<=100000)&&!saving&&(!baseline||dirty);
 async function handleSubmit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(!canSave)return;
  setSaving(true);
  const form=new FormData(event.currentTarget);form.set("completed",completed===true?"yes":"no");form.set("quantity",quantity);form.set("timeZone",timeZone);form.set("note",note);
  try{
   await saveDailyLog(initiativeId,form);
   const next={completed,quantity,note};setBaseline(next);
   setToast({message:baseline?"تم حفظ التعديل":"تم تسجيل متابعة الليلة",error:false});
  }catch(error){setToast({message:error instanceof Error?error.message:"تعذر حفظ المتابعة، حاول مرة أخرى.",error:true});}
  finally{setSaving(false);}
 }
 return <form onSubmit={handleSubmit} className="grid gap-4">
  {toast&&<div role="status" aria-live="polite" className={"fixed left-1/2 top-4 z-[100] flex w-[min(92vw,420px)] -translate-x-1/2 items-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold shadow-lg "+(toast.error?"border-red-200 bg-red-50 text-red-800":"border-blue-200 bg-blue-600 text-white")}><CheckCircle2 size={18}/>{toast.message}</div>}
  <input type="hidden" name="completed" value={completed===true?"yes":"no"}/>
  <input type="hidden" name="quantity" value={quantity}/>
  <input type="hidden" name="timeZone" value={timeZone}/>
  {!withinDates&&<div role="status" className="rounded-xl border border-[#e5e0d4] bg-[#f7f5ee] p-3 text-xs font-bold text-stone-600">{startDate&&nightDate<startDate?"لم تبدأ المتابعة بعد. تبدأ في "+startDate:"انتهت مدة المتابعة اليومية لهذه المبادرة."}</div>}
  <div className="rounded-2xl border border-[#e7e1d2] bg-[#fbfaf5] p-4">
   <div className="mb-3 flex items-center gap-2 text-sm font-extrabold text-[#214631]"><MoonStar size={18}/> إقرار الليلة</div>
   <p className="mb-3 text-xs leading-6 text-stone-600">هل أقمتَ الليل هذه الليلة؟ تُحتسب الليلة من الخامسة مساءً حتى ما قبل الخامسة مساءً من اليوم التالي، وفق توقيت جهازك المحلي.</p>
   <div className="grid grid-cols-2 gap-2">
    <button type="button" onClick={()=>setCompleted(true)} className={completed===true?"rounded-xl border border-[#8eae91] bg-[#e9f3e8] p-3 text-sm font-extrabold text-[#205b36]":"rounded-xl border border-[#e5e0d4] bg-white p-3 text-sm font-bold text-stone-600"}>نعم، قمتُ الليل</button>
    <button type="button" onClick={()=>{setCompleted(false);setQuantity("0");}} className={completed===false?"rounded-xl border border-[#d8b8a9] bg-[#fbefea] p-3 text-sm font-extrabold text-[#8b4938]":"rounded-xl border border-[#e5e0d4] bg-white p-3 text-sm font-bold text-stone-600"}>لم أقم الليلة</button>
   </div>
  </div>
  <div className="rounded-2xl border border-[#e7e1d2] p-4">
   <label className="mb-3 block text-sm font-extrabold text-[#214631]">عدد الآيات التي قرأتها في الصلاة</label>
   <div className="mb-3 grid grid-cols-3 gap-2">{presets.map(n=><button key={n} type="button" disabled={completed!==true} onClick={()=>setQuantity(String(n))} className={quantity===String(n)?"rounded-xl border border-[#8eae91] bg-[#e9f3e8] px-2 py-3 text-base font-black text-[#205b36] disabled:opacity-40":"rounded-xl border border-[#e5e0d4] bg-[#fbfaf5] px-2 py-3 text-base font-black text-[#31533d] disabled:opacity-40"}>{n.toLocaleString("en-US")}</button>)}</div>
   <input type="text" inputMode="numeric" value={quantity} onChange={e=>setQuantity(normalizeDigits(e.target.value))} disabled={!completed} placeholder="أو اكتب العدد: ١٠ / 100 / ١٠٠٠" className="w-full rounded-xl border border-[#e0e5da] bg-white p-3 text-sm text-[#244633] outline-none focus:border-[#86a68c] disabled:bg-stone-100"/>
   <p className="mt-2 text-[11px] text-stone-500">يمكنك إدخال الأرقام العربية أو الإنجليزية، والعدد قابل للتعديل.</p>
  </div>
  <label className="grid gap-2 text-xs font-bold text-[#315b41]">ملحوظة (اختيارية)<textarea name="note" rows={2} maxLength={500} value={note} onChange={e=>setNote(e.target.value)} className="w-full rounded-xl border border-[#e0e5da] bg-white p-3 text-sm font-normal text-[#244633]"/></label>
  <button type="submit" disabled={!canSave} className="hero-primary justify-center disabled:cursor-not-allowed disabled:opacity-50">{saving?<><LoaderCircle size={17} className="animate-spin"/> جارٍ الحفظ...</>:dirty?"حفظ التعديل":baseline?"تم حفظ متابعة الليلة":"حفظ متابعة الليلة"} <CheckCircle2 size={17}/></button>
  <p className="text-center text-[11px] leading-6 text-stone-500"><Sparkles size={12} className="mr-1 inline"/> اجعلها خبيئةً بينك وبين الله؛ فهذه المتابعة عهدٌ ذاتيٌّ لا وسيلةٌ للمفاخرة.</p>
 </form>;
}