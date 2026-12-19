import Link from "next/link";
import {createClient} from "@/lib/supabase/server";
import {BookOpen,ArrowLeft,GraduationCap,Sparkles,Search} from "lucide-react";
import {CourseCarousel} from "@/components/content-card-carousels";
export default async function Courses({searchParams}:{searchParams?:Promise<{q?:string;category?:string}>}){
 const params=await searchParams;const q=(params?.q||"").trim();const category=(params?.category||"").trim();const supabase=await createClient();
 let query=supabase.from("courses").select("id,title,description,level,category,duration_label,program_type,featured,cover_url").eq("published",true).order("featured",{ascending:false}).order("created_at",{ascending:false});
 if(q)query=query.ilike("title","%"+q+"%");
 if(category)query=query.eq("category",category);
 const [{data:courses},{data:categoryRows}]=await Promise.all([query,supabase.from("courses").select("category").eq("published",true).order("category")]);
 const categories=Array.from(new Set((categoryRows||[]).map(x=>x.category).filter(Boolean)));
 return <main className="courses-shell min-h-screen"><header className="student-topbar"><div className="container flex h-[76px] items-center justify-between"><Link href="/" className="brand-lockup"><span className="brand-mark"><BookOpen size={23}/></span><span><b>مِداد</b><small>المسارات التعليمية</small></span></Link><Link href="/dashboard" className="student-admin-link">مساحة الطالب <ArrowLeft size={15}/></Link></div></header>
 <section className="courses-hero"><div className="container"><span className="section-eyebrow">مَكْتَبَةُ الْبَرَامِج</span><h1>الدورات والمسارات العلمية</h1><p>برامج متدرجة، وسلاسل علمية، ودورات متخصصة؛ اختر مسارك وتابع تقدمك في موضع واحد.</p><div className="courses-hero-badge"><GraduationCap size={17}/>{courses?.length||0} نتيجة</div></div></section>
 <section className="container courses-list-section"><form className="mb-7 grid gap-3 rounded-2xl border border-[#e8e4d8] bg-[#fffefa] p-4 sm:grid-cols-[1fr_220px_auto]"><label className="flex items-center gap-2 rounded-xl border border-[#e8e4d8] bg-white px-3"><Search size={17} className="text-stone-400"/><input name="q" defaultValue={q} placeholder="ابحث عن دورة أو برنامج..." className="w-full bg-transparent p-3 text-sm outline-none"/></label><select name="category" defaultValue={category} className="rounded-xl border border-[#e8e4d8] bg-white px-3 py-3 text-sm"><option value="">كل التصنيفات</option>{categories.map(x=><option key={x} value={x}>{x}</option>)}</select><button className="rounded-xl bg-[#174832] px-6 py-3 text-sm font-bold text-white">بحث</button></form>
 {courses?.length?<CourseCarousel items={(courses||[]) as any[]}/>:<div className="courses-empty"><span><Sparkles size={25}/></span><h2>{q||category?"لا توجد نتائج مطابقة":"تُهيَّأ المسارات العلمية"}</h2><p>{q||category?"جرّب تعديل عبارة البحث أو اختيار تصنيف آخر.":"ستظهر هنا البرامج فور إتاحتها من إدارة مِداد."}</p><Link href="/courses" className="course-tile-link">عرض كل البرامج <ArrowLeft size={16}/></Link></div>}</section></main>;
}
