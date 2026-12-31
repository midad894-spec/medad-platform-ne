"use client";
import {useMemo,useState} from "react";
import {createClient} from "@/lib/supabase/client";
import {saveTemplateDesign} from "./actions";

type NameStyle={x:number;y:number;fontSize:number;color:string;fontFamily:string;align:"right"|"center"|"left";bold:boolean};
const DEFAULT_NAME:NameStyle={x:50,y:52,fontSize:30,color:"#173f2d",fontFamily:"Noto Sans Arabic",align:"center",bold:true};
function readName(value:unknown):NameStyle{
 const raw=value as any;
 if(raw?.name)return {...DEFAULT_NAME,...raw.name};
 const old=Array.isArray(raw?.fields)?raw.fields.find((f:any)=>f.key==="student"):null;
 return old?{...DEFAULT_NAME,x:Number(old.x)||50,y:Number(old.y)||52,fontSize:Number(old.fontSize)||30,color:old.color||DEFAULT_NAME.color,align:old.align||"center",bold:old.bold===true}:DEFAULT_NAME;
}
export default function CertificateTemplateEditor({templateId,title,backgroundPath,layout}:{templateId:string;title:string;backgroundPath:string|null;layout:unknown}){
 const [name,setName]=useState<NameStyle>(()=>readName(layout));
 const [bg,setBg]=useState(backgroundPath||"");
 const [uploading,setUploading]=useState(false),[saving,setSaving]=useState(false),[notice,setNotice]=useState(""),[error,setError]=useState("");
 const supabase=useMemo(()=>createClient(),[]);
 const imageUrl=bg?supabase.storage.from("certificate-templates").getPublicUrl(bg).data.publicUrl:"";
 const update=(patch:Partial<NameStyle>)=>setName(v=>({...v,...patch}));
 const upload=async(file:File)=>{
  setError("");setNotice("");
  if(!["image/png","image/jpeg","image/webp"].includes(file.type)){setError("ارفع صورة الشهادة PNG أو JPG أو WebP.");return;}
  if(file.size>8*1024*1024){setError("الحد الأقصى 8 ميجابايت.");return;}
  setUploading(true);
  try{const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";const path=`templates/${templateId}/${Date.now()}.${ext}`;const {error}=await supabase.storage.from("certificate-templates").upload(path,file,{upsert:true,contentType:file.type,cacheControl:"3600"});if(error)throw error;setBg(path);setNotice("رُفعت الشهادة الجاهزة. حدّد موضع الاسم ثم احفظ.");}
  catch(e){setError(e instanceof Error?e.message:"تعذّر رفع الشهادة.");}finally{setUploading(false);}
 };
 const save=async()=>{setSaving(true);setError("");setNotice("");try{await saveTemplateDesign(templateId,{version:2,name},bg||null);setNotice("حُفظ قالب الشهادة.");}catch(e){setError(e instanceof Error?e.message:"تعذّر الحفظ.");}finally{setSaving(false);}};
 return <section className="mt-5 rounded-2xl border border-[#e8e4d8] bg-[#fbfaf5] p-4 sm:p-5">
  <div className="flex flex-wrap items-center justify-between gap-3"><div><span className="text-[10px] font-bold tracking-widest text-[#9b7a3d]">قالب الشهادة الجاهز</span><h3 className="mt-1 text-base font-extrabold text-[#174832]">{title}</h3><p className="mt-1 text-xs text-stone-500">ارفع خلفية الشهادة، وحدّد موضع اسم الطالب؛ ويُضاف اسم الدورة أو المبادرة ورقم الشهادة وتاريخ الإصدار تلقائيًا.</p></div>
   <label className="inline-flex cursor-pointer items-center rounded-xl border border-[#d9cfb9] bg-white px-3 py-2 text-xs font-bold text-[#315d42]">{uploading?"جارٍ الرفع…":"رفع صورة الشهادة الجاهزة"}<input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" disabled={uploading} onChange={e=>{const file=e.target.files?.[0];if(file)void upload(file);e.currentTarget.value="";}}/></label>
  </div>
  <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(250px,.7fr)]">
   <div className="relative mx-auto aspect-[1.414/1] w-full overflow-hidden rounded-xl border border-[#d8cfb9] bg-white shadow-sm">
    {imageUrl?<img src={imageUrl} alt="الشهادة المرفوعة" className="absolute inset-0 h-full w-full object-fill"/>:<div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-stone-500">ارفع صورة الشهادة الجاهزة لتظهر المعاينة هنا.</div>}
    <div className="absolute z-10 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap px-2" style={{left:name.x+"%",top:name.y+"%",fontFamily:name.fontFamily,fontSize:`clamp(10px,${name.fontSize/7.5}vw,${name.fontSize}px)`,color:name.color,textAlign:name.align,fontWeight:name.bold?700:400}}>{imageUrl?"اسم الطالب":""}</div>
   </div>
   <div className="rounded-xl border border-[#e8e4d8] bg-white p-4">
    <h4 className="text-sm font-bold text-[#174832]">موضع اسم الطالب</h4>
    <div className="mt-3 space-y-3">
     <label className="block text-xs text-stone-600">نوع الخط<select value={name.fontFamily} onChange={e=>update({fontFamily:e.target.value})} className="mt-1 w-full rounded-lg border border-stone-200 p-2"><option value="Noto Sans Arabic">Noto Sans Arabic</option><option value="IBM Plex Sans Arabic">IBM Plex Sans Arabic</option><option value="Tajawal">Tajawal</option><option value="Cairo">Cairo</option><option value="Amiri">Amiri</option><option value="Aref Ruqaa">Aref Ruqaa</option><option value="Noto Naskh Arabic">Noto Naskh Arabic</option><option value="Changa">Changa</option><option value="El Messiri">El Messiri</option><option value="Almarai">Almarai</option><option value="Tahoma">Tahoma</option><option value="Arial">Arial</option></select></label>
     <label className="block text-xs text-stone-600">حجم الاسم: {name.fontSize}px<input type="range" min="10" max="72" value={name.fontSize} onChange={e=>update({fontSize:Number(e.target.value)})} className="mt-1 w-full"/></label>
     <label className="flex items-center justify-between text-xs text-stone-600">لون الاسم<input type="color" value={name.color} onChange={e=>update({color:e.target.value})} className="h-9 w-14 rounded border p-1"/></label>
     <label className="block text-xs text-stone-600">الموضع الأفقي: {name.x}%<input type="range" min="5" max="95" value={name.x} onChange={e=>update({x:Number(e.target.value)})} className="mt-1 w-full"/></label>
     <label className="block text-xs text-stone-600">الموضع الرأسي: {name.y}%<input type="range" min="5" max="95" value={name.y} onChange={e=>update({y:Number(e.target.value)})} className="mt-1 w-full"/></label>
     <label className="block text-xs text-stone-600">محاذاة الاسم<select value={name.align} onChange={e=>update({align:e.target.value as NameStyle["align"]})} className="mt-1 w-full rounded-lg border border-stone-200 p-2"><option value="right">يمين</option><option value="center">وسط</option><option value="left">يسار</option></select></label>
     <label className="flex items-center gap-2 text-xs text-stone-600"><input type="checkbox" checked={name.bold} onChange={e=>update({bold:e.target.checked})}/> خط عريض</label>
    </div>
    <button type="button" disabled={saving||uploading||!bg} onClick={()=>void save()} className="mt-4 w-full rounded-xl bg-[#174832] px-4 py-3 text-xs font-bold text-white disabled:opacity-50">{saving?"جارٍ الحفظ…":"حفظ إعدادات الاسم"}</button>
    {notice&&<p className="mt-3 text-xs text-emerald-700">{notice}</p>}{error&&<p className="mt-3 text-xs text-red-700">{error}</p>}
   </div>
  </div>
 </section>;
}
