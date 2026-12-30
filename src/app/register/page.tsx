"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ArrowLeft, BookOpen, Loader2, Sparkles } from "lucide-react";

export default function Register() {
  const [name,setName]=useState("");
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  const [existingAccount,setExistingAccount]=useState(false);
  const router=useRouter();

  async function resend() {
    if(!email||existingAccount)return;
    setBusy(true);setMessage("");
    const {error}=await createClient().auth.resend({type:"signup",email,options:{emailRedirectTo:`${process.env.NEXT_PUBLIC_SITE_URL||window.location.origin}/auth/callback`}});
    setBusy(false);
    setMessage(error
      ? "لم تُرسل رسالة جديدة. قد يكون هناك حدّ أمان مؤقت؛ انتظر المدة الموضحة ثم حاول مرة واحدة."
      : "قُبل طلب الإرسال. إذا كان الحساب غير مؤكّد فقد تصلك رسالة؛ أما الحساب المؤكّد بالفعل فلن يحتاج إلى رسالة أخرى.");
  }

  async function submit(e:React.FormEvent) {
    e.preventDefault();setBusy(true);setMessage("");setExistingAccount(false);
    const {data,error}=await createClient().auth.signUp({email,password,options:{data:{full_name:name},emailRedirectTo:`${process.env.NEXT_PUBLIC_SITE_URL||window.location.origin}/auth/callback`}});
    setBusy(false);
    if(error){setMessage(error.message.includes("rate")||error.status===429?"تم تجاوز حد إرسال الرسائل مؤقتًا. انتظر قليلًا قبل المحاولة مرة أخرى.":"تعذّر إنشاء الحساب. إذا كان البريد مستخدمًا من قبل، انتقل إلى تسجيل الدخول أو استعادة كلمة المرور.");return;}
    if(data.user&&Array.isArray(data.user.identities)&&data.user.identities.length===0){setExistingAccount(true);setMessage("هذا البريد مسجّل بالفعل. لن نرسل رسالة تأكيد جديدة لحساب موجود؛ سجّل الدخول أو استعد كلمة المرور.");return;}
    if(data.session){router.push("/dashboard");router.refresh();}
    else setMessage("أُرسل طلب التسجيل. افتح رسالة التأكيد إن وصلتك، ثم ارجع إلى المنصة.");
  }

  return (
    <main className="relative grid min-h-screen overflow-hidden bg-[#f4f0e7] px-4 py-8 text-[#26352d] sm:px-6 lg:grid-cols-[1.05fr_.95fr] lg:px-0">
      <div aria-hidden className="pointer-events-none absolute -right-28 -top-28 h-80 w-80 rounded-full border border-[#b9a47b]/25"/>
      <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full border border-[#b9a47b]/20"/>
      <section className="relative z-10 mx-auto flex w-full max-w-md flex-col justify-center py-8 lg:px-8">
        <Link href="/" className="mb-9 inline-flex items-center gap-3 self-start">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#344b3d] text-[#e6d5ae] shadow-lg shadow-[#344b3d]/15"><BookOpen size={23}/></span>
          <span><b className="block text-2xl tracking-wide">مِداد</b><small className="text-xs text-[#7c806f]">يَسْرِي بِنُورِ الْيَقِين</small></span>
        </Link>
        <div className="rounded-[2rem] border border-[#e3ddce] bg-[#fffdf8]/90 p-6 shadow-[0_24px_70px_rgba(55,64,49,.08)] backdrop-blur sm:p-9">
          <span className="mb-5 inline-flex items-center gap-2 rounded-full bg-[#edf0e8] px-3 py-1.5 text-xs font-bold text-[#536b55]"><Sparkles size={14}/> بداية مسار جديد</span>
          <h1 className="text-3xl font-bold leading-tight">أنشئ حسابك في مِداد</h1>
          <p className="mt-3 text-sm leading-7 text-[#77796e]">انضم إلى مساحات العلم، واحفظ تقدمك، وتابع ما تلتحق به من برامج ومبادرات.</p>
          <form onSubmit={submit} className="mt-7 space-y-4">
            <label className="block text-sm font-bold">الاسم الكامل
              <input required autoComplete="name" value={name} onChange={e=>setName(e.target.value)} className="mt-2 w-full rounded-xl border border-[#e3dfd3] bg-white px-4 py-3.5 font-normal outline-none transition focus:border-[#71866e] focus:ring-4 focus:ring-[#71866e]/10"/>
            </label>
            <label className="block text-sm font-bold">البريد الإلكتروني
              <input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-[#e3dfd3] bg-white px-4 py-3.5 font-normal outline-none transition focus:border-[#71866e] focus:ring-4 focus:ring-[#71866e]/10" dir="ltr"/>
            </label>
            <label className="block text-sm font-bold">كلمة المرور
              <input required minLength={8} type="password" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-[#e3dfd3] bg-white px-4 py-3.5 font-normal outline-none transition focus:border-[#71866e] focus:ring-4 focus:ring-[#71866e]/10" dir="ltr"/>
              <span className="mt-1.5 block text-xs font-normal text-[#858477]">ثمانية أحرف على الأقل.</span>
            </label>
            {message&&<div className="space-y-3 rounded-xl border border-[#e8e1d2] bg-[#f8f5ed] p-3"><p role="status" className="text-sm leading-7 text-[#536b55]">{message}</p>{!existingAccount&&<button type="button" onClick={resend} disabled={busy||!email} className="text-sm font-bold text-[#405d48] underline decoration-[#c6b995] underline-offset-4 disabled:opacity-50">إعادة طلب رسالة التأكيد</button>}{existingAccount&&<div className="flex flex-wrap gap-4 text-sm font-bold"><Link href="/login" className="underline">تسجيل الدخول</Link><Link href="/forgot-password" className="underline">استعادة كلمة المرور</Link></div>}</div>}
            <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#344b3d] px-5 py-4 font-bold text-white shadow-lg shadow-[#344b3d]/15 transition hover:bg-[#263b30] disabled:opacity-60">{busy&&<Loader2 className="animate-spin" size={18}/>}إنشاء الحساب <ArrowLeft size={17}/></button>
          </form>
          <div className="my-6 h-px bg-[#ebe6da]"/>
          <p className="text-center text-sm text-[#77796e]">لديك حساب بالفعل؟ <Link href="/login" className="font-bold text-[#405d48] underline decoration-[#c6b995] underline-offset-4">سجّل الدخول</Link></p>
        </div>
        <Link href="/" className="mt-7 inline-flex items-center justify-center gap-2 text-sm text-[#77796e] hover:text-[#344b3d]">العودة إلى الصفحة الرئيسية <ArrowLeft size={15}/></Link>
      </section>
      <aside className="relative hidden min-h-screen items-center justify-center overflow-hidden bg-[#344b3d] px-10 py-16 text-[#f5f0e4] lg:flex">
        <div aria-hidden className="absolute inset-0 opacity-[.12]" style={{backgroundImage:"radial-gradient(circle at 1px 1px, #e6d5ae 1px, transparent 0)",backgroundSize:"26px 26px"}}/>
        <div aria-hidden className="absolute -bottom-40 -left-32 h-[34rem] w-[34rem] rounded-full border border-[#d6c49a]/20"/>
        <div aria-hidden className="absolute -bottom-24 -left-16 h-[26rem] w-[26rem] rounded-full border border-[#d6c49a]/20"/>
        <div className="relative z-10 max-w-lg text-center">
          <span className="mx-auto mb-9 grid h-20 w-20 place-items-center rounded-[1.8rem] border border-[#d6c49a]/30 bg-white/5 text-[#e6d5ae]"><BookOpen size={36}/></span>
          <p className="text-sm tracking-[.25em] text-[#d6c49a]">مِداد · يَسْرِي بِنُورِ الْيَقِين</p>
          <p className="mt-12 font-serif text-4xl leading-[1.9] text-[#f3ead7]">وَقُلْ رَبِّ زِدْنِي عِلْمًا</p>
          <p className="mt-4 text-sm text-[#d6c49a]">سورة طه · الآية ١١٤</p>
          <p className="mx-auto mt-10 max-w-sm text-base leading-9 text-[#e1dfd2]/80">أهلًا بك في طريقٍ تُرتّب فيه المعرفة، وتُبنى فيه العادة، ويُرجى أن يمتدّ فيه الأثر.</p>
        </div>
      </aside>
    </main>
  );
}