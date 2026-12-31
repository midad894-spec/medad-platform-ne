"use client";
import {useState} from "react";
import {Plus,Trash2,GripVertical} from "lucide-react";
type Field={key:string;label:string;type:string;enabled:boolean;required:boolean;builtin?:boolean;options?:string[]};
export default function RegistrationFieldsEditor({initialFields,saveAction}:{initialFields:Field[];saveAction:(formData:FormData)=>Promise<void>}){
 const [fields,setFields]=useState<Field[]>(initialFields);
 function patch(key:string,changes:Partial<Field>){setFields(v=>v.map(f=>f.key===key?{...f,...changes}:f));}
 function add(){const key="custom_"+Date.now().toString(36);setFields(v=>[...v,{key,label:"حقل جديد",type:"text",enabled:true,required:false,builtin:false}]);}
 return <form action={saveAction} className="space-y-4">
  <div className="space-y-3">{fields.map((field,index)=><article key={field.key} className="rounded-2xl border border-[#e4e1d5] bg-[#fffefa] p-4"><input type="hidden" name="field_keys" value={field.key}/><input type="hidden" name={"type_"+field.key} value={field.type}/><div className="flex flex-wrap items-center gap-3"><GripVertical size={16} className="text-stone-400"/><b className="text-sm text-[#214631]">{field.builtin?"حقل أساسي":"حقل مخصص"}</b><span className="text-[10px] text-stone-400">{field.key}</span><div className="mr-auto flex items-center gap-3"><label className="flex items-center gap-1 text-xs"><input type="checkbox" name={"enabled_"+field.key} checked={field.enabled} onChange={e=>patch(field.key,{enabled:e.target.checked})}/> مفعّل</label><label className="flex items-center gap-1 text-xs"><input type="checkbox" name={"required_"+field.key} checked={field.required} disabled={!field.enabled} onChange={e=>patch(field.key,{required:e.target.checked})}/> إجباري</label>{!field.builtin&&<button type="button" onClick={()=>setFields(v=>v.filter(f=>f.key!==field.key))} className="text-red-700" aria-label="حذف الحقل"><Trash2 size={16}/></button>}</div></div><label className="mt-3 block text-xs font-bold text-stone-600">اسم الحقل<input name={"label_"+field.key} value={field.label} onChange={e=>patch(field.key,{label:e.target.value})} required className="mt-2 w-full rounded-xl border border-[#dedfd5] bg-white p-3 text-sm font-normal"/></label></article>)}</div>
  <button type="button" onClick={add} className="inline-flex items-center gap-2 rounded-xl border border-dashed border-[#a9b99f] bg-[#f7faf5] px-4 py-3 text-sm font-bold text-[#315b41]"><Plus size={17}/> إضافة حقل جديد</button>
  <p className="text-xs leading-6 text-stone-500">الاسم والبريد الإلكتروني وكلمة المرور تظل حقولًا أساسية للحساب. يمكنك التحكم في بقية البيانات، وإضافة حقول مخصصة، دون حذف بيانات الأعضاء الحاليين.</p>
  <button type="submit" className="dashboard-order-save">حفظ نموذج إنشاء الحساب</button>
 </form>;
}
