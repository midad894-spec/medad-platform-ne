"use client";

import {useEffect,useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {createClient} from "@/lib/supabase/client";
import CountrySelect from "@/components/country-select";

type RegistrationField={key:string;label:string;type:string;enabled:boolean;required:boolean;builtin?:boolean;options?:string[]};
const DEFAULT_FIELDS:RegistrationField[]=[
 {key:"age",label:"العمر",type:"age",enabled:true,required:false,builtin:true},
 {key:"nationality",label:"الجنسية",type:"country",enabled:true,required:false,builtin:true},
 {key:"gender",label:"الجنس",type:"gender",enabled:true,required:false,builtin:true},
 {key:"residence_country",label:"الدولة المقيم بها",type:"country",enabled:true,required:false,builtin:true},
 {key:"phone",label:"رقم الهاتف",type:"phone",enabled:true,required:false,builtin:true}
];
export default function Register(){
 const [name,setName]=useState("");
 const [email,setEmail]=useState("");
 const [password,setPassword]=useState("");
 const [message,setMessage]=useState("");
 const [busy,setBusy]=useState(false);
 const [existingAccount,setExistingAccount]=useState(false);
 const [fields,setFields]=useState<RegistrationField[]>(DEFAULT_FIELDS);
 const [values,setValues]=useState<Record<string,string>>({});
 const router=useRouter();
 useEffect(()=>{let active=true;createClient().from("registration_form_settings").select("fields").eq("id",true).maybeSingle().then(({data})=>{if(active&&Array.isArray(data?.fields))setFields(data.fields as RegistrationField[]);});return()=>{active=false};},[]);
 function setField(key:string,value:string){setValues(v=>({...v,[key]:value}));}
 async function resend(){
  if(!email||existingAccount)return;
  setBusy(true);setMessage("");
  const {error}=await createClient().auth.resend({type:"signup",email,options:{emailRedirectTo:`${process.env.NEXT_PUBLIC_SITE_URL||window.location.origin}/auth/callback`}});
  setBusy(false);
  setMessage(error?"لم تُرسل رسالة جديدة. قد يكون هناك حدّ أمان مؤقت؛ انتظر المدة الموضحة ثم حاول مرة واحدة.":"قُبل طلب الإرسال. إذا كان الحساب غير مؤكّد فقد تصلك رسالة؛ أما الحساب المؤكّد بالفعل فلن يحتاج إلى رسالة أخرى.");
 }
 async function submit(e:React.FormEvent){
  e.preventDefault();setBusy(true);setMessage("");setExistingAccount(false);
  const activeFields=fields.filter(f=>f.enabled);
  const customFields=Object.fromEntries(activeFields.filter(f=>f.key.startsWith("custom_")).map(f=>[f.key,values[f.key]||""]));
  const metadata:Record<string,any>={full_name:name.trim(),custom_fields:customFields};
  for(const key of ["age","nationality","gender","residence_country","phone"]){if(activeFields.some(f=>f.key===key))metadata[key]=values[key]||"";}
  const age=metadata.age;
  if(age)metadata.age=String(Number(age));
  const {data,error}=await createClient().auth.signUp({email,password,options:{data:metadata,emailRedirectTo:`${process.env.NEXT_PUBLIC_SITE_URL||window.location.origin}/auth/callback`}});
  setBusy(false);
  if(error){setMessage(error.message.includes("rate")||error.status===429?"تم تجاوز حد إرسال الرسائل مؤقتًا. انتظر قليلًا قبل المحاولة مرة أخرى.":"تعذّر إنشاء الحساب. إذا كان البريد مستخدمًا من قبل، انتقل إلى تسجيل الدخول أو استعادة كلمة المرور.");return;}
  if(data.user&&Array.isArray(data.user.identities)&&data.user.identities.length===0){setExistingAccount(true);setMessage("هذا البريد مسجّل بالفعل. لن نرسل رسالة تأكيد جديدة لحساب موجود؛ سجّل الدخول أو استعد كلمة المرور.");return;}
  if(data.session){router.push("/dashboard");router.refresh();}
  else setMessage("أُرسل طلب التسجيل. افتح رسالة التأكيد إن وصلتك، ثم ارجع إلى المنصة.");
 }
 function renderField(field:RegistrationField){
  const common="mt-2 w-full rounded-xl border border-[#dedfd5] bg-white p-3 font-normal";
  if(field.type==="age")return <select required={field.required} value={values[field.key]||""} onChange={e=>setField(field.key,e.target.value)} className={common}><option value="">اختر العمر</option>{Array.from({length:100},(_,i)=>i+1).map(age=><option key={age} value={age}>{age}</option>)}</select>;
  if(field.type==="country")return <CountrySelect value={values[field.key]||""} onChange={v=>setField(field.key,v)} required={field.required}/>;
  if(field.type==="gender")return <select required={field.required} value={values[field.key]||""} onChange={e=>setField(field.key,e.target.value)} className={common}><option value="">اختر</option><option value="male">ذكر</option><option value="female">أنثى</option></select>;
  if(field.type==="number")return <input type="number" required={field.required} value={values[field.key]||""} onChange={e=>setField(field.key,e.target.value)} className={common}/>;
  return <input type={field.type==="phone"?"tel":"text"} required={field.required} value={values[field.key]||""} onChange={e=>setField(field.key,e.target.value)} className={common} dir={field.type==="phone"?"ltr":"auto"} placeholder={field.type==="phone"?"اختياري":""}/>;
 }
 return <main className="grid min-h-screen place-items-center px-5 py-12"><section className="glass w-full max-w-xl rounded-3xl p-8"><Link href="/" className="text-2xl font-bold">مِداد</Link><h1 className="mt-8 text-2xl font-bold">إنشاء حساب طالب</h1><p className="mt-2 text-sm leading-7 text-stone-500">أدخل بياناتك الأساسية، ويمكنك ترك البيانات الاختيارية دون إجابة.</p>
 <form onSubmit={submit} className="mt-6 space-y-4">
  <label className="block text-sm font-bold">الاسم الكامل <span className="text-red-600">*</span><input required value={name} onChange={e=>setName(e.target.value)} className={commonClass}/></label>
  {fields.filter(f=>f.enabled).map(field=><label key={field.key} className="block text-sm font-bold">{field.label}{field.required?<span className="text-red-600"> *</span>:<span className="mr-1 text-xs font-normal text-stone-400">(اختياري)</span>}{renderField(field)}</label>)}
  <label className="block text-sm font-bold">البريد الإلكتروني <span className="text-red-600">*</span><input required type="email" value={email} onChange={e=>setEmail(e.target.value)} className={commonClass} dir="ltr"/></label>
  <label className="block text-sm font-bold">كلمة المرور <span className="text-red-600">*</span><input required minLength={8} type="password" value={password} onChange={e=>setPassword(e.target.value)} className={commonClass} dir="ltr"/></label>
  {message&&<div className="space-y-2"><p role="status" className="text-sm leading-7 text-medad-green">{message}</p>{!existingAccount&&<button type="button" onClick={resend} disabled={busy||!email} className="text-sm font-bold underline disabled:opacity-50">إعادة طلب رسالة التأكيد</button>}{existingAccount&&<div className="flex flex-wrap gap-4 text-sm font-bold"><Link href="/login" className="underline">تسجيل الدخول</Link><Link href="/forgot-password" className="underline">استعادة كلمة المرور</Link></div>}</div>}
  <button disabled={busy} className="w-full rounded-xl bg-medad-green p-3 font-bold text-white">{busy?"جارٍ التنفيذ...":"إنشاء الحساب"}</button>
 </form><p className="mt-5 text-sm text-stone-600">لديك حساب؟ <Link href="/login" className="font-bold underline">سجّل الدخول</Link></p></section></main>;
}
const commonClass="mt-2 w-full rounded-xl border border-[#dedfd5] bg-white p-3 font-normal";
