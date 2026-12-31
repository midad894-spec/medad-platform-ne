"use client";

import {useEffect,useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {createClient} from "@/lib/supabase/client";
import {Loader2,BookOpen} from "lucide-react";

export default function AuthFinish(){
  const router=useRouter();
  const [message,setMessage]=useState("جارٍ تأكيد الرابط وفتح حسابك...");
  const [failed,setFailed]=useState(false);

  useEffect(()=>{
    let active=true;
    async function finish(){
      const params=new URLSearchParams(window.location.search);
      const code=params.get("code");
      const requested=params.get("next")||"/dashboard";
      const next=requested.startsWith("/")&&!requested.startsWith("//")?requested:"/dashboard";
      const authError=params.get("error");

      if(authError){
        if(active){setFailed(true);setMessage("تعذّر إكمال الرابط. قد يكون منتهي الصلاحية أو سبق استخدامه. إذا كان هذا رابط تأكيد البريد، فجرّب تسجيل الدخول؛ وإذا نسيت كلمة المرور فاطلب رابط استعادتها.");}
        return;
      }

      const supabase=createClient();
      if(code){
        const {error}=await supabase.auth.exchangeCodeForSession(code);
        if(error){
          if(active){setFailed(true);setMessage("تم فتح رابط المنصة، لكن تعذّر إنشاء جلسة الدخول في هذا المتصفح. افتح الرابط من نفس المتصفح الذي أنشأت منه الحساب، أو استخدم استعادة كلمة المرور.");}
          return;
        }
        if(next==="/reset-password") sessionStorage.setItem("medad_password_recovery","1");
      }

      const {data,error}=await supabase.auth.getSession();
      if(!error&&data.session){
        window.location.replace(next);
        return;
      }
      if(active){setFailed(true);setMessage("لم تكتمل جلسة الدخول. افتح الرابط في نفس المتصفح الذي استخدمته عند التسجيل، أو استعد كلمة المرور لتسجيل الدخول.");}
    }
    finish();
    return ()=>{active=false;};
  },[router]);

  return <main className="grid min-h-screen place-items-center px-5 py-12"><section className="glass w-full max-w-md rounded-3xl p-8 text-center"><Link href="/" className="mb-7 inline-flex items-center gap-3 text-2xl font-bold"><BookOpen/>مِداد</Link>{!failed&&<Loader2 className="mx-auto mb-5 animate-spin text-medad-green" size={30}/>}<h1 className="text-xl font-bold">{failed?"تعذّر إكمال تسجيل الدخول":"جارٍ تفعيل الدخول"}</h1><p role="status" className="mt-4 text-sm leading-8 text-stone-600">{message}</p>{failed&&<div className="mt-6 grid gap-3"><Link href="/login" className="rounded-xl bg-medad-green p-3 font-bold text-white">الانتقال لتسجيل الدخول</Link><Link href="/forgot-password" className="rounded-xl border border-stone-300 p-3 font-bold">استعادة كلمة المرور</Link></div>}</section></main>;
}