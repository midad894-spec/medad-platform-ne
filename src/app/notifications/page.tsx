import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {markAllNotificationsRead,markNotificationRead} from "./actions";
import {ArrowRight,Bell,CheckCircle2,ExternalLink,CheckCheck} from "lucide-react";
export default async function NotificationsPage(){
 const db=await createClient();
 const {data:{user}}=await db.auth.getUser();
 if(!user)redirect("/login");
 const [{data:rows},{data:receipts}]=await Promise.all([
  db.from("notifications").select("id,title,body,href,kind,created_at").eq("is_published",true).or("recipient_id.is.null,recipient_id.eq."+user.id).order("created_at",{ascending:false}).limit(100),
  db.from("notification_reads").select("notification_id").eq("user_id",user.id)
 ]);
 const readIds=new Set((receipts||[]).map((x:any)=>x.notification_id));
 const unread=(rows||[]).filter((n:any)=>!readIds.has(n.id)).length;
 return <main className="student-shell min-h-screen">
  <header className="student-topbar"><div className="container flex h-[76px] items-center justify-between"><Link href="/dashboard" className="brand-lockup"><span className="brand-mark"><Bell size={22}/></span><span><b>مِداد</b><small>مركز الإشعارات</small></span></Link><Link href="/dashboard" className="student-admin-link"><ArrowRight size={16}/> العودة لمساحة الطالب</Link></div></header>
  <div className="container student-content">
   <section className="student-welcome"><div><span className="section-eyebrow">مِداد | تواصلٌ لا ينقطع</span><h1>مركز الإشعارات</h1><p>كل ما يرد إليك من تنويهات ورسائل مِداد في موضع واحد.</p></div><span className="student-welcome-icon"><Bell size={29}/></span></section>
   <section className="student-panel mt-5"><div className="student-panel-heading"><div><span className="section-eyebrow">رسائلك الواردة</span><h2>الإشعارات</h2></div><div className="flex flex-wrap items-center gap-3"><span className="student-pill active">{unread} غير مقروء</span>{unread>0&&<form action={markAllNotificationsRead}><button className="inline-flex items-center gap-2 rounded-lg border border-[#d8e3d7] px-3 py-2 text-[11px] font-bold text-[#41694a] hover:bg-[#f3f6f0]"><CheckCheck size={14}/> تحديد الكل كمقروء</button></form>}</div></div>
    {(rows||[]).length?(rows||[]).map((n:any)=>{const isRead=readIds.has(n.id);return <article key={n.id} className="student-certificate"><span>{isRead?<CheckCircle2 size={19}/>:<Bell size={19}/>}</span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><b>{n.title}</b>{!isRead&&<span className="rounded-full bg-[#e8c77f55] px-2 py-1 text-[10px] font-bold text-[#6f5726]">جديد</span>}</div><small>{new Date(n.created_at).toLocaleString("ar")}</small><p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-stone-600">{n.body}</p><div className="mt-3 flex flex-wrap items-center gap-4">{n.href&&<Link href={n.href} className="inline-flex items-center gap-1 text-xs font-bold text-[#41694a]">فتح الرابط <ExternalLink size={13}/></Link>}{!isRead&&<form action={markNotificationRead.bind(null,n.id)}><button className="rounded-lg border border-[#d8e3d7] px-3 py-2 text-[11px] font-bold text-[#41694a]">تحديد كمقروء</button></form>}</div></div></article>}) : <div className="student-empty compact"><Bell size={27}/><b>لا توجد إشعارات حتى الآن</b><p>ستظهر هنا الرسائل والتنويهات التي تُرسل إليك.</p></div>}
   </section>
  </div>
 </main>;
}
