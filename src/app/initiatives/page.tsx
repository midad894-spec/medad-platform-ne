import Link from "next/link";
import {createClient} from "@/lib/supabase/server";
import {joinInitiative} from "./actions";
import AutoCarousel from "@/components/auto-carousel";
import {CalendarDays,ArrowLeft,Sparkles,ClipboardCheck,Lock,Search,CheckCircle2} from "lucide-react";

function dateLabel(value:string|null,calendar:"gregory"|"islamic"="gregory"){
 if(!value)return "تحدد لاحقًا";
 const parsed=new Date(value+"T12:00:00+03:00");
 const locale=calendar==="islamic"?"ar-QA-u-ca-islamic":"ar-QA";
 return new Intl.DateTimeFormat(locale,{day:"numeric",month:"long",year:"numeric",timeZone:"Asia/Qatar"}).format(parsed);
}
function state(r:any){
 const now=Date.now();
 const ended=!!r.end_date&&new Date(r.end_date+"T23:59:59.999+03:00").getTime()<now;
 const notOpen=!!r.registration_opens_at&&new Date(r.registration_opens_at).getTime()>now;
 const closed=!!r.registration_closes_at&&new Date(r.registration_closes_at).getTime()<now;
 const canJoin=r.status==="published"&&!ended&&!notOpen&&!closed;
 const label=ended?"انتهت المبادرة":r.status==="closed"?"التسجيل مغلق":notOpen?"يفتح التسجيل لاحقًا":closed?"انتهى التسجيل":"التسجيل متاح";
 return {ended,notOpen,closed,canJoin,label};
}
export default async function Initiatives({searchParams}:{searchParams?:Promise<{scope?:string;q?:string;view?:string}>}){
 const params=await searchParams;
 const scope=params?.scope==="mine"?"mine":"all";
 const view=params?.view==="archive"?"archive":params?.view==="open"?"open":"all";
 const q=(params?.q||"").trim();
 const db=await createClient();
 const [{data:rows},{data:{user}},{data:settingsRow}]=await Promise.all([
  db.from("initiatives").select("id,title,description,cover_url,status,start_date,end_date,registration_opens_at,registration_closes_at,tracking_enabled,tracking_title").in("status",["published","closed"]).eq("is_visible",true).order("start_date",{ascending:false}),
  db.auth.getUser(),
  db.from("homepage_settings").select("content").eq("id",true).maybeSingle()
 ]);
 const {data:joined}=user?await db.from("initiative_participations").select("initiative_id,status").eq("user_id",user.id):{data:[] as any[]};
 const joinedMap=new Map((joined||[]).map(x=>[x.initiative_id,x.status]));
 const intervalSeconds=Number((settingsRow?.content as any)?.carousel_interval_seconds)||6;
 const filtered=(rows||[]).filter((r:any)=>{
  if(scope==="mine"&&!joinedMap.has(r.id))return false;
  if(q&&!((r.title||"").toLocaleLowerCase("ar").includes(q.toLocaleLowerCase("ar"))||(r.description||"").toLocaleLowerCase("ar").includes(q.toLocaleLowerCase("ar"))))return false;
  const s=state(r);
  if(view==="archive"&&!s.ended&&r.status!=="closed"&&!s.closed)return false;
  if(view==="open"&&(s.ended||r.status!=="published"||s.closed))return false;
  return true;
 });
 const activeCount=(rows||[]).filter((r:any)=>state(r).canJoin).length;
 const archiveCount=(rows||[]).filter((r:any)=>state(r).ended||r.status==="closed"||state(r).closed).length;
 const queryBase=(nextView:string)=>"/initiatives?scope="+scope+"&view="+nextView+(q?"&q="+encodeURIComponent(q):"");
 return <main className="courses-shell min-h-screen" dir="rtl">
  <header className="student-topbar"><div className="container flex h-[76px] items-center justify-between"><Link href="/" className="brand-lockup"><span className="brand-mark"><CalendarDays size={22}/></span><span><b>مِداد</b><small>المبادرات والأنشطة</small></span></Link><nav className="student-main-nav"><Link href="/courses">الدورات</Link><Link href="/library">المكتبة</Link><Link href="/calendar">التقويم</Link></nav><Link href={user?"/dashboard":"/login"} className="student-admin-link">{user?"مساحة الطالب":"تسجيل الدخول"} <ArrowLeft size={15}/></Link></div></header>
  <section className="courses-hero courses-hero-editorial initiatives-hero"><div className="container"><div className="courses-breadcrumb"><Link href="/">الرئيسية</Link><span>/</span><span>المبادرات</span></div><div className="courses-hero-layout"><div><span className="section-eyebrow">مَسَاحَاتُ الْعَمَلِ وَالْأَثَر</span><h1>المبادرات والأنشطة</h1><p>العلم يثمر عملًا؛ هنا مساحات للمشاركة العملية، ومتابعة ما تنجزه، وخطوات صغيرة يتراكم بها الأثر.</p></div><div className="courses-hero-seal"><CalendarDays size={30}/><span>أثرٌ يُرى</span><small>مشاركةٌ ومتابعةٌ ونماء</small></div></div><div className="courses-hero-meta"><span><ClipboardCheck size={16}/> {activeCount} مبادرة متاحة للتسجيل</span><span><Sparkles size={16}/> {archiveCount} مبادرة في الأرشيف</span></div></div></section>
  <section className="container courses-list-section courses-list-editorial">
   <div className="courses-list-heading"><div><span className="section-eyebrow">مَوَاضِعُ لِلْعَمَلِ وَالْمُدَاوَمَة</span><h2>{scope==="mine"?"مبادراتك ومشاركاتك":"استكشف المبادرات"}</h2><p>{scope==="mine"?"تابع المبادرات التي انضممت إليها وسجّل تقدمك.":"اختر مبادرة متاحة، وتعرّف إلى غايتها وآلية المشاركة فيها."}</p></div><div className="courses-scope-tabs"><Link href={"/initiatives?scope=all&view="+view} className={"courses-scope-tab "+(scope==="all"?"active":"")}>كل المبادرات</Link>{user&&<Link href={"/initiatives?scope=mine&view="+view} className={"courses-scope-tab "+(scope==="mine"?"active":"")}>مبادراتي</Link>}</div></div>
   <form method="get" className="courses-search-panel"><input type="hidden" name="scope" value={scope}/><input type="hidden" name="view" value={view}/><label className="courses-search-field"><Search size={18}/><input name="q" defaultValue={q} placeholder="ابحث باسم المبادرة أو غايتها..."/></label><button type="submit"><Search size={16}/> بحث</button></form>
   <div className="initiatives-view-tabs"><Link href={queryBase("all")} className={view==="all"?"active":""}>الكل</Link><Link href={queryBase("open")} className={view==="open"?"active":""}>متاحة للتسجيل</Link><Link href={queryBase("archive")} className={view==="archive"?"active":""}>الأرشيف والمنتهية</Link></div>
   <div className="initiatives-results-line"><span>{filtered.length} مبادرة</span><span>{view==="archive"?"مبادرات سابقة أو مغلقة":view==="open"?"مبادرات يمكن الانضمام إليها":"المبادرات المنشورة وسجل المشاركات"}</span></div>
   {filtered.length?<AutoCarousel intervalSeconds={intervalSeconds} autoPlay={scope!=="mine"&&view!=="archive"} label="المبادرات">{filtered.map((r:any,i:number)=>{const s=state(r);const isJoined=joinedMap.has(r.id);return <article key={r.id} className="course-tile initiative-tile"><div className="course-tile-art">{r.cover_url?<img src={r.cover_url} alt="" className="h-full w-full object-cover"/>:<><span className="course-tile-index">{String(i+1).padStart(2,"0")}</span><span className="course-tile-symbol"><CalendarDays size={27}/></span></>}</div><div className="course-tile-content"><div className="initiative-card-status"><span className="course-level">{s.label}</span>{s.ended&&<span className="admin-status draft">الأرشيف</span>}{isJoined&&<span className="initiative-joined-tag"><CheckCircle2 size={11}/> مشارك</span>}</div><h2>{r.title}</h2><p>{user?(r.description||"تفاصيل المبادرة وآلية المشاركة."):"سجّل حسابك لتتعرّف إلى تفاصيل المبادرة وآلية المشاركة."}</p><div className="initiative-dates"><span><small>البداية · ميلادي</small>{dateLabel(r.start_date)}<small>هجري</small>{dateLabel(r.start_date,"islamic")} هـ</span><span><small>النهاية · ميلادي</small>{r.end_date?dateLabel(r.end_date):"مفتوحة المدة"}{r.end_date&&<><small>هجري</small>{dateLabel(r.end_date,"islamic")} هـ</>}</span></div>{user&&r.tracking_enabled&&<div className="initiative-tracking-note"><ClipboardCheck size={16}/> {r.tracking_title||"تتضمن المبادرة متابعة يومية"}</div>}
 <div className="initiative-card-actions"><Link href={"/initiatives/"+r.id} className="initiative-details-link">تفاصيل المبادرة <ArrowLeft size={14}/></Link>{!user?<Link href="/register" className="hero-primary w-full justify-center">أنشئ حسابًا للمشاركة <ArrowLeft size={16}/></Link>:isJoined?<Link href={"/initiatives/"+r.id} className="hero-primary w-full justify-center">متابعة الإنجاز <ArrowLeft size={16}/></Link>:s.canJoin?<form action={joinInitiative}><input type="hidden" name="initiative_id" value={r.id}/><button className="hero-primary w-full justify-center">انضم إلى المبادرة <ArrowLeft size={16}/></button></form>:<div className="initiative-closed-note"><Lock size={15}/>{s.label}</div>}</div>
 </div></article>})}</AutoCarousel>:<div className="courses-empty"><span><Sparkles size={25}/></span><h2>{scope==="mine"?"لم تشارك في مبادرة بعد":q?"لا توجد مبادرات تطابق البحث":view==="archive"?"لا توجد مبادرات في الأرشيف":"تُهيَّأ المبادرات القادمة"}</h2><p>{scope==="mine"?"استكشف المبادرات المتاحة واختر ما يناسبك للمشاركة.":"ستظهر هنا المبادرات التي تختار الإدارة إتاحتها للعلن."}</p><Link href="/initiatives?scope=all&view=all" className="course-tile-link">استكشف المبادرات <ArrowLeft size={16}/></Link></div>}
  </section>
 </main>;
}
