"use client";

import {useMemo,useState} from "react";
import {createClient} from "@/lib/supabase/client";
import {saveTemplateDesign} from "./actions";

type FieldKey="brand"|"heading"|"intro"|"student"|"courseIntro"|"course"|"date"|"serial"|"qr"|"signature";
type LayoutField={key:FieldKey;label:string;x:number;y:number;fontSize:number;color:string;align:"right"|"center"|"left";bold:boolean};
type TemplateLayout={version:number;fields:LayoutField[]};
const DEFAULT_FIELDS:LayoutField[]=[
 {key:"brand",label:"اسم المنصة",x:50,y:12,fontSize:17,color:"#8b6b2d",align:"center",bold:true},
 {key:"heading",label:"عنوان الشهادة",x:50,y:25,fontSize:34,color:"#174832",align:"center",bold:true},
 {key:"intro",label:"عبارة التقديم",x:50,y:37,fontSize:16,color:"#657368",align:"center",bold:false},
 {key:"student",label:"اسم الطالب",x:50,y:47,fontSize:30,color:"#173f2d",align:"center",bold:true},
 {key:"courseIntro",label:"عبارة إتمام الدورة",x:50,y:58,fontSize:15,color:"#657368",align:"center",bold:false},
 {key:"course",label:"اسم الدورة",x:50,y:67,fontSize:23,color:"#96733b",align:"center",bold:true},
 {key:"date",label:"تاريخ الإصدار",x:16,y:87,fontSize:12,color:"#536457",align:"center",bold:true},
 {key:"serial",label:"رقم الشهادة",x:16,y:78,fontSize:11,color:"#315d42",align:"center",bold:true},
 {key:"qr",label:"رمز التحقق QR",x:50,y:87,fontSize:27,color:"#123d2c",align:"center",bold:false},
 {key:"signature",label:"توقيع الإدارة",x:83,y:85,fontSize:13,color:"#315d42",align:"center",bold:true}
];
function normalizeLayout(value:unknown):TemplateLayout{
 const raw=value as Partial<TemplateLayout>|null;
 if(!raw||!Array.isArray(raw.fields))return {version:1,fields:DEFAULT_FIELDS.map(x=>({...x}))};
 const valid=raw.fields.filter((f):f is LayoutField=>!!f&&typeof f.key==="string"&&DEFAULT_FIELDS.some(d=>d.key===f.key));
 const fields=DEFAULT_FIELDS.map(base=>({...base,...(valid.find(f=>f.key===base.key)||{})}));
 return {version:1,fields};
}
export default function CertificateTemplateEditor({templateId,title,backgroundPath,layout}:{templateId:string;title:string;backgroundPath:string|null;layout:unknown}){
 const [design,setDesign]=useState<TemplateLayout>(()=>normalizeLayout(layout));
 const [selected,setSelected]=useState<FieldKey>("student");
 const [draggingKey,setDraggingKey]=useState<FieldKey|null>(null);
 const [bg,setBg]=useState(backgroundPath||"");
 const [uploading,setUploading]=useState(false);
 const [saving,setSaving]=useState(false);
 const [notice,setNotice]=useState("");
 const [error,setError]=useState("");
 const selectedField=useMemo(()=>design.fields.find(f=>f.key===selected)||design.fields[0],[design,selected]);
 const supabase=useMemo(()=>createClient(),[]);
 const imageUrl=bg?supabase.storage.from("certificate-templates").getPublicUrl(bg).data.publicUrl:"";
 const update=(patch:Partial<LayoutField>)=>setDesign(current=>({...current,fields:current.fields.map(f=>f.key===selected?{...f,...patch}:f)}));
 const uploadBackground=async(file:File)=>{
  setError("");setNotice("");
  if(!["image/png","image/jpeg","image/webp"].includes(file.type)){setError("ارفع صورة PNG أو JPG أو WebP.");return;}
  if(file.size>8*1024*1024){setError("الحد الأقصى لحجم الصورة 8 ميجابايت.");return;}
  setUploading(true);
  try{
   const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";
   const path=`templates/${templateId}/${Date.now()}.${ext}`;
   const {error:uploadError}=await supabase.storage.from("certificate-templates").upload(path,file,{upsert:true,contentType:file.type,cacheControl:"3600"});
   if(uploadError)throw uploadError;
   setBg(path);setNotice("تم رفع خلفية القالب. اضغط حفظ التصميم لاعتمادها.");
  }catch(e){setError(e instanceof Error?e.message:"تعذّر رفع الصورة.");}
  finally{setUploading(false);}
 };
 const save=async()=>{
  setSaving(true);setError("");setNotice("");
  try{await saveTemplateDesign(templateId,design,bg||null);setNotice("حُفظ تصميم القالب بنجاح.");}
  catch(e){setError(e instanceof Error?e.message:"تعذّر حفظ التصميم.");}
  finally{setSaving(false);}
 };
 const sample=(key:FieldKey)=>({brand:"مِنصَّة مِداد التعليمية",heading:"شهادة إتمام",intro:"تُشهد منصة مِداد بأن",student:"اسم الطالب",courseIntro:"قد أتمّ متطلبات الدورة التعليمية",course:"اسم الدورة التعليمية",date:"١٥ ديسمبر ٢٠٢٦",serial:"MD-XXXXXXXXXXXX",qr:"QR",signature:"إدارة مِداد"}[key]);
 return <section className="mt-5 rounded-2xl border border-[#e8e4d8] bg-[#fbfaf5] p-4 sm:p-5">
  <div className="flex flex-wrap items-center justify-between gap-3">
   <div><span className="text-[10px] font-bold tracking-widest text-[#9b7a3d]">محرر القالب</span><h3 className="mt-1 text-base font-extrabold text-[#174832]">{title}</h3><p className="mt-1 text-xs text-stone-500">اسحب عناصر الشهادة داخل المعاينة، ثم اضبط حجمها ولونها ومحاذاتها.</p></div>
   <label className="inline-flex cursor-pointer items-center rounded-xl border border-[#d9cfb9] bg-white px-3 py-2 text-xs font-bold text-[#315d42]">
    {uploading?"جارٍ الرفع…":"رفع خلفية الشهادة"}
    <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" disabled={uploading} onChange={e=>{const f=e.target.files?.[0];if(f)void uploadBackground(f);e.currentTarget.value="";}}/>
   </label>
  </div>
  <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(230px,.7fr)]">
   <div className="min-w-0">
    <div className="relative mx-auto aspect-[1.414/1] w-full overflow-hidden rounded-xl border-[7px] border-double border-[#c9ad6b] bg-[#fffdf7] shadow-sm" onPointerMove={e=>{if(!draggingKey)return;const rect=e.currentTarget.getBoundingClientRect();const x=Math.max(3,Math.min(97,((e.clientX-rect.left)/rect.width)*100));const y=Math.max(4,Math.min(96,((e.clientY-rect.top)/rect.height)*100));setDesign(current=>({...current,fields:current.fields.map(f=>f.key===draggingKey?{...f,x,y}:f)}));}} onPointerUp={()=>setDraggingKey(null)} onPointerCancel={()=>setDraggingKey(null)} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const rect=e.currentTarget.getBoundingClientRect();const key=e.dataTransfer.getData("text/medad-field") as FieldKey;if(!DEFAULT_FIELDS.some(f=>f.key===key))return;const x=Math.max(3,Math.min(97,((e.clientX-rect.left)/rect.width)*100));const y=Math.max(4,Math.min(96,((e.clientY-rect.top)/rect.height)*100));setDesign(current=>({...current,fields:current.fields.map(f=>f.key===key?{...f,x,y}:f)}));setSelected(key);}}>
     {imageUrl&&<img src={imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover"/>}
     <div className="pointer-events-none absolute inset-[2%] border border-[#c9ad6b]/60"/>
     {design.fields.map(field=><button key={field.key} type="button" draggable onDragStart={e=>{e.dataTransfer.setData("text/medad-field",field.key);e.dataTransfer.effectAllowed="move";setSelected(field.key);}} onPointerDown={e=>{e.preventDefault();setSelected(field.key);setDraggingKey(field.key);e.currentTarget.setPointerCapture(e.pointerId);}} onClick={()=>setSelected(field.key)} style={{touchAction:"none",left:`${field.x}%`,top:`${field.y}%`,fontSize:`clamp(7px,${field.fontSize/7.5}vw, ${field.fontSize}px)`,color:field.color,textAlign:field.align,fontWeight:field.bold?800:500,transform:"translate(-50%,-50%)",maxWidth:"46%"}} className={`absolute z-10 cursor-grab rounded-md px-1.5 py-1 leading-tight outline-none ${selected===field.key?"ring-2 ring-[#b18d48] bg-white/75":"hover:ring-1 hover:ring-[#b18d48]/70"}`}>
      {field.key==="qr"?"▦":sample(field.key)}
     </button>)}
    </div>
    <p className="mt-2 text-center text-[10px] text-stone-500">معاينة تجريبية — اسحب أي عنصر لتغيير موضعه. ستظهر بيانات الطالب الحقيقية عند إصدار الشهادة.</p>
   </div>
   <div className="rounded-xl border border-[#e8e4d8] bg-white p-4">
    <h4 className="font-bold text-sm text-[#174832]">العناصر</h4>
    <div className="mt-3 grid grid-cols-2 gap-2">
     {design.fields.map(f=><button type="button" key={f.key} onClick={()=>setSelected(f.key)} className={`rounded-lg border px-2 py-2 text-[10px] font-bold ${selected===f.key?"border-[#9b7a3d] bg-[#f4f0e5] text-[#174832]":"border-stone-200 text-stone-600"}`}>{f.label}</button>)}
    </div>
    {selectedField&&<div className="mt-4 space-y-3 border-t border-stone-100 pt-4">
     <p className="text-xs font-bold text-[#174832]">تنسيق: {selectedField.label}</p>
     <label className="block text-[10px] text-stone-600">حجم الخط: {selectedField.fontSize}px<input type="range" min="9" max="42" value={selectedField.fontSize} onChange={e=>update({fontSize:Number(e.target.value)})} className="mt-1 w-full"/></label>
     <label className="flex items-center justify-between text-[10px] text-stone-600">اللون<input type="color" value={selectedField.color} onChange={e=>update({color:e.target.value})} className="h-8 w-12 cursor-pointer rounded border border-stone-200 bg-white p-1"/></label>
     <label className="block text-[10px] text-stone-600">المحاذاة<select value={selectedField.align} onChange={e=>update({align:e.target.value as LayoutField["align"]})} className="mt-1 w-full rounded-lg border border-stone-200 p-2"><option value="right">يمين</option><option value="center">وسط</option><option value="left">يسار</option></select></label>
     <label className="flex items-center gap-2 text-[10px] text-stone-600"><input type="checkbox" checked={selectedField.bold} onChange={e=>update({bold:e.target.checked})}/> خط عريض</label>
    </div>}
    <div className="mt-4 flex flex-wrap gap-2">
     <button type="button" onClick={()=>setDesign({version:1,fields:DEFAULT_FIELDS.map(f=>({...f}))})} className="rounded-lg border border-stone-200 px-3 py-2 text-[10px] font-bold text-stone-600">إعادة الترتيب الافتراضي</button>
     <button type="button" disabled={saving||uploading} onClick={()=>void save()} className="rounded-lg bg-[#174832] px-4 py-2 text-[10px] font-bold text-white disabled:opacity-50">{saving?"جارٍ الحفظ…":"حفظ التصميم"}</button>
    </div>
    {notice&&<p className="mt-3 text-[10px] text-emerald-700">{notice}</p>}
    {error&&<p className="mt-3 text-[10px] text-red-700">{error}</p>}
   </div>
  </div>
 </section>;
}
