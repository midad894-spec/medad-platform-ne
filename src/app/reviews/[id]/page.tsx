import Link from "next/link";
import {notFound} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {ArrowRight,Star,MessageCircle} from "lucide-react";

export default async function ReviewPage({params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 const db=await createClient();
 const [{data:review},{data:settings}]=await Promise.all([
  db.from("user_reviews").select("id,display_name,affiliation,content").eq("id",id).eq("is_published",true).maybeSingle(),
  db.from("user_reviews_settings").select("section_eyebrow,section_title,is_enabled").eq("id",true).maybeSingle()
 ]);
 if(!review||settings?.is_enabled===false)notFound();
 return <main className="student-shell min-h-screen"><header className="student-topbar"><div className="container flex h-[76px] items-center justify-between"><Link href="/dashboard" className="brand-lockup"><span className="brand-mark"><MessageCircle size={22}/></span><span><b>مِداد</b><small>تجارب أهل مداد</small></span></Link><Link href="/dashboard" className="student-more"><ArrowRight size={15}/> لوحة الطالب</Link></div></header><div className="container mx-auto max-w-3xl py-12 sm:py-20"><Link href="/dashboard" className="review-back-link"><ArrowRight size={15}/> العودة إلى لوحة الطالب</Link><article className="review-full-card"><span className="section-eyebrow">{settings?.section_eyebrow||"تجارب أهل مداد"}</span><div className="review-stars mt-5" aria-label="خمس نجوم"><Star/><Star/><Star/><Star/><Star/></div><h1>{settings?.section_title||"صدى الأثر"}</h1><blockquote>«{review.content}»</blockquote><div className="review-full-author"><span>{review.display_name.trim().slice(0,1)}</span><div><b>{review.display_name}</b>{review.affiliation&&<small>{review.affiliation}</small>}</div></div></article></div></main>;
}
