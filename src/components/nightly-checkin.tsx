"use client";
import {useState} from "react";
import {CheckCircle2, MoonStar, Sparkles} from "lucide-react";
import {saveDailyLog} from "@/app/initiatives/[id]/actions";

const presets=[10,100,1000];
function normalizeDigits(value:string){return value.replace(/[٠-٩]/g,d=>String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[۰-۹]/g,d=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[^0-9]/g,"");}
export default function NightlyCheckin({initiativeId,initialQuantity,initialCompleted,initialNote}:{initiativeId:string;initialQuantity:number|null;initialCompleted:boolean|null;initialNote:string}){
 const [completed,setCompleted]=useState<boolean|null>(initialCompleted);
 const [quantity,setQuantity]=useState(initialQuantity===null?"":String(initialQuantity));
 const [note,setNote]=useState(initialNote);
 return <form action={saveDailyLog.bind(null,initiativeId)} className="grid gap-4">
  <input type="hidden" name="completed" value={completed===true?"yes":"no"}/>
  <input type="hidden" name="quantity" value={quantity}/>
  <div className="rounded-2xl border border-[#e7e1d2] bg-[#fbfaf5] p-4">
   <div className="mb-3 flex items-center gap-2 text-sm font-extrabold text-[#214631]"><MoonStar size={18}/> إقرار الليلة</div>
   <p className="mb-3 text-xs leading-6 text-stone-600">هل أقمتَ الليل هذه الليلة؟ اختر إجابتك لتكتمل متابعة هذا اليوم.</p>
   <div className="grid grid-cols-2 gap-2">
    <button type="button" onClick={()=>setCompleted(true)} className={completed===true?"rounded-xl border border-[#8eae91] bg-[#e9f3e8] p-3 text-sm font-extrabold text-[#205b36]":"rounded-xl border border-[#e5e0d4] bg-white p-3 text-sm font-bold text-stone-600"}>نعم، قمتُ الليل</button>
    <button type="button" onClick={()=>{setCompleted(false);setQuantity("0");}} className={completed===false?"rounded-xl border border-[#d8b8a9] bg-[#fbefea] p-3 text-sm font-extrabold text-[#8b4938]":"rounded-xl border border-[#e5e0d4] bg-white p-3 text-sm font-bold text-stone-600"}>لم أقم الليلة</button>
   </div>
  </div>
  <div className="rounded-2xl border border-[#e7e1d2] p-4">
   <label className="mb-3 block text-sm font-extrabold text-[#214631]">عدد الآيات التي قرأتها في الصلاة</label><p className="mb-3 text-xs leading-6 text-stone-500">اختر مقدارًا سريعًا أو أدخل عددًا مخصصًا بنفسك.</p>
   <div className="mb-3 grid grid-cols-3 gap-2">{presets.map(n=><button key={n} type="button" disabled={completed!==true} onClick={()=>setQuantity(String(n))} className={quantity===String(n)?"rounded-xl border border-[#8eae91] bg-[#e9f3e8] px-2 py-3 text-base font-black text-[#205b36] disabled:opacity-40":"rounded-xl border border-[#e5e0d4] bg-[#fbfaf5] px-2 py-3 text-base font-black text-[#31533d] disabled:opacity-40"}>{n.toLocaleString("en-US")}</button>)}</div>
   <input type="text" inputMode="numeric" value={quantity} onChange={e=>setQuantity(normalizeDigits(e.target.value))} disabled={!completed} placeholder="اكتب عددًا مخصصًا: مثل ٢٥٠ أو ١٥٠٠" className="w-full rounded-xl border border-[#e0e5da] bg-white p-3 text-sm text-[#244633] outline-none focus:border-[#86a68c] disabled:bg-stone-100"/>
   <p className="mt-2 text-[11px] text-stone-500">يمكنك إدخال الأرقام العربية أو الإنجليزية، والعدد قابل للتعديل.</p>
  </div>
  <label className="grid gap-2 text-xs font-bold text-[#315b41]">ملحوظة (اختيارية)<textarea name="note" rows={2} maxLength={500} value={note} onChange={e=>setNote(e.target.value)} className="w-full rounded-xl border border-[#e0e5da] bg-white p-3 text-sm font-normal text-[#244633]"/></label>
  <button disabled={completed===null||(completed&&(!quantity||Number(quantity)>100000))} className="hero-primary justify-center disabled:cursor-not-allowed disabled:opacity-50">حفظ متابعة الليلة <CheckCircle2 size={17}/></button>
  <p className="text-center text-[11px] leading-6 text-stone-500"><Sparkles size={12} className="mr-1 inline"/> اجعلها خبيئةً بينك وبين الله؛ فهذه المتابعة عهدٌ ذاتيٌّ لا وسيلةٌ للمفاخرة.</p>
 </form>;
}
