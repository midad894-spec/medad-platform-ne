"use client";

import {useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {createClient} from "@/lib/supabase/client";
import {BookOpen} from "lucide-react";

export default function Register(){
  const [name,setName]=useState("");
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  const [existingAccount,setExistingAccount]=useState(false);
  const router=useRouter();

  async function resend(){
    if(!email||existingAccount)return;
    setBusy(true);setMessage("");
    const {error}=await createClient().auth.resend({type:"signup",email,options:{emailRedirectTo:`${process.env.NEXT_PUBLIC_SITE_URL||window.location.origin}/auth/callback`}});
    setBusy(false);
    setMessage(error
      ? "لم تُرسل رسالة جديدة. قد يكون هناك حدّ أمان مؤقت؛ انتظر المدة الموضحة ثم حاول مرة واحدة."
      : "قُبل طلب الإرسال. إذا كان الحساب غير مؤكّد فقد تصلك رسالة؛ أما الحساب المؤكّد بالفعل فلن يحتاج إلى رسالة أخرى.");
  }

  async function submit(e:React.FormEvent){
    e.preventDefault();setBusy(true);setMessage("");setExistingAccount(false);
    const {data,error}=await createClient().auth.signUp({email,password,options:{data:{full_name:name},emailRedirectTo:`${process.env.NEXT_PUBLIC_SITE_URL||window.location.origin}/auth/callback`}});
    setBusy(false);
    if(error){setMessage(error.message.includes("rate")||error.status===429?"تم تجاوز حد إرسال الرسائل مؤقتًا. انتظر قليلًا قبل المحاولة مرة أخرى.":"تعذّر إنشاء الحساب. إذا كان البريد مستخدمًا من قبل، انتقل إلى تسجيل الدخول أو استعادة كلمة المرور.");return;}
    if(data.user&&Array.isArray(data.user.identities)&&data.user.identities.length===0){
      setExistingAccount(true);
      setMessage("هذا البريد مسجّل بالفعل. لن نرسل رسالة تأكيد جديدة لحساب موجود؛ سجّل الدخول أو استعد كلمة المرور.");
      return;
    }
    if(data.session){router.push("/dashboard");router.refresh();}
    else setMessage("أُرسل طلب التسجيل. افتح رسالة التأكيد إن وصلتك، ثم ارجع إلى المنصة.");
  }

  return <main className="auth-page grid min-h-screen place-items-center px-5 py-12"><section className="auth-panel w-full max-w-md"><Link href="/" className="auth-brand"><span className="auth-brand-mark"><BookOpen/></span><span className="flex flex-col"><b className="font-bold text-2xl">مِداد</b><small className="text-xs text-[#98763A]">يَسْرِي بِنُورِ الْيَقِين</small></span></Link><h1 className="mt-8 text-2xl font-bold">إنشاء حساب طالب</h1><form onSubmit={submit} className="mt-6 space-y-4"><label className="block text-sm font-bold">الاسم الكامل<input required value={name} onChange={e=>setName(e.target.value)} className="mt-2 w-full rounded-xl border p-3 font-normal"/></label><label className="block text-sm font-bold">البريد الإلكتروني<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full rounded-xl border p-3 font-normal" dir="ltr"/></label><label className="block text-sm font-bold">كلمة المرور<input required minLength={8} type="password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-2 w-full rounded-xl border p-3 font-normal" dir="ltr"/></label>{message&&<div className="space-y-2"><p role="status" className="text-sm leading-7 text-medad-green">{message}</p>{!existingAccount&&<button type="button" onClick={resend} disabled={busy||!email} className="text-sm font-bold underline disabled:opacity-50">إعادة طلب رسالة التأكيد</button>}{existingAccount&&<div className="flex flex-wrap gap-4 text-sm font-bold"><Link href="/login" className="underline">تسجيل الدخول</Link><Link href="/forgot-password" className="underline">استعادة كلمة المرور</Link></div>}</div>}<button disabled={busy} className="auth-submit w-full">{busy?"جارٍ التنفيذ...":"إنشاء الحساب"}</button></form><p className="mt-5 text-sm text-stone-600">لديك حساب؟ <Link href="/login" className="font-bold underline">سجّل الدخول</Link></p></section></main>;
}