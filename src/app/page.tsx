import Link from "next/link";
import {createClient} from "@/lib/supabase/server";
import ReviewsMarquee from "@/components/reviews-marquee";
import HomepageFeaturedCourses from "@/components/homepage-featured-courses";
import HomepageCalendar from "@/components/homepage-calendar";
import FooterSocialLinks from "@/components/footer-social-links";
import {buildProgramCalendarItems} from "@/lib/program-calendar";
import { ArrowLeft, ArrowUpLeft, Award, BookMarked, BookOpen, CalendarDays, CheckCircle2, Compass, GraduationCap, LibraryBig, ListChecks, LockKeyhole, Sparkles, Users, Video, MessageCircle } from "lucide-react";

const defaultPillars = [
  { icon: BookOpen, title: "مَسَارٌ يُحْكِمُ الْخُطَى", text: "مساراتٌ متآلفة، ومقرراتٌ متدرجة، وخطواتٌ معلومة؛ فلا يتيه الطالب بين البدايات، ولا ينقطع به الطريق عن غايته." },
  { icon: Video, title: "مَعْرِفَةٌ تَجِدُ مَوْضِعَهَا", text: "تجتمع مادة الدرس ووسائله وتقويمه في موضعٍ واحد؛ لتبقى عناية المتعلم منصرفةً إلى الفهم والتحصيل، لا إلى ملاحقة الروابط." },
  { icon: CheckCircle2, title: "أَثَرٌ يُرَى وَيُتَابَع", text: "موضعٌ يحفظ للطالب سيره: ما تلقّاه، وما أتمّه، وما ينتظره؛ فيعود إلى تعلّمه من حيث انتهى، لا من حيث بدأ." },
  { icon: Award, title: "إِنْجَازٌ مَوْثُوق", text: "توثيقٌ للمنجزات بإصداراتٍ منضبطة، وأرقامٍ مستقلة، ووسائل تحقق تصون موثوقية الشهادة." },
  { icon: Users, title: "عَمَلٌ يُدَارُ بِبَصِيرَة", text: "إدارةٌ تجمع شؤون البرامج والمنتسبين وفريق العمل، وتوزّع المسؤوليات بصلاحياتٍ واضحة ومساراتٍ قابلة للمتابعة." },
  { icon: LibraryBig, title: "مَكْتَبَةٌ تُوَسِّعُ الْمَدَارِكَ", text: "وعاءٌ للكتب والمراجع والمواد المساندة، يقرّب مصادر المعرفة ويصلها بسياقاتها التعليمية." },
  { icon: CalendarDays, title: "مَبَادَرَاتٌ تُحَوِّلُ الْعِلْمَ إِلَى عَمَل", text: "مبادراتٌ تنقل المعاني من حيّز التلقي إلى ميدان الممارسة، ومواعيدٌ تنتظم في تقويمٍ جامع." },
  { icon: MessageCircle, title: "صِلَةٌ لَا تَنْقَطِع", text: "نافذةٌ للسؤال والاقتراح، وصلةٌ تحفظ وضوح التواصل بين المتعلم والقائمين على المنصة." },
];

const defaultStages = [
  { n: "01", title: "تبيّن وجهتك", text: "تأمّل المسارات المتاحة، واستبصر مقاصدها ومقرراتها، واختر منها ما يلائم وجهتك." },
  { n: "02", title: "اعقد العزم وابدأ", text: "التحق ببرنامجك، وخذ موضعك من أول الطريق، وامضِ في وحداته على ترتيبها." },
  { n: "03", title: "لازم طريقك", text: "تابع دروسك وتطبيقاتك، واستعن بمساحتك لتتبين ما استقرّ وما يحتاج إلى مزيد عناية." },
  { n: "04", title: "اجنِ ثمرة السعي", text: "احتفِ بإنجازك الموثّق، وشارك شهادتك برابطٍ يتيح التحقق منها." },
];

export default async function Home() {
  const db=await createClient();
  const [{data:reviews},{data:reviewSettings},{data:homeSettings},{data:publishedCourses},{data:calendarEvents},{data:calendarCourses},{data:calendarInitiatives}]=await Promise.all([db.from("user_reviews").select("id,display_name,affiliation,content").eq("is_published",true).order("sort_order",{ascending:true}).order("created_at",{ascending:false}).limit(30),db.from("user_reviews_settings").select("section_eyebrow,section_title,section_description,helper_text,is_enabled").eq("id",true).maybeSingle(),db.from("homepage_settings").select("content").eq("id",true).maybeSingle(),db.from("courses").select("id,title,description,cover_url,category,starts_at,ends_at,featured,show_coming_soon").eq("published",true).eq("status","published").order("featured",{ascending:false}).order("created_at",{ascending:false}).limit(12),db.from("events").select("id,title,description,starts_at,ends_at,initiative_id,course_id,course_event_type,initiative_event_type").eq("visibility","public").or("initiative_id.not.is.null,course_id.not.is.null").order("starts_at",{ascending:true}).limit(150),db.from("courses").select("id,title,description,starts_at,ends_at,registration_closes_at,calendar_visible,published,status").eq("published",true).eq("status","published"),db.from("initiatives").select("id,title,description,status,is_visible,calendar_visible,start_date,end_date,registration_opens_at,registration_closes_at").in("status",["published","closed"]).eq("is_visible",true)]);
  const derivedCalendar=buildProgramCalendarItems(calendarCourses||[],calendarInitiatives||[]);
  const manualCalendar=(calendarEvents||[]).filter((e:any)=>!e.course_event_type&&!e.initiative_event_type).map((e:any)=>({id:e.id,title:e.title,description:e.description,item_type:"event",starts_at:e.starts_at,ends_at:e.ends_at,course_id:e.course_id,initiative_id:e.initiative_id}));
  const calendarItems=[...derivedCalendar,...manualCalendar].sort((a:any,b:any)=>new Date(a.starts_at).getTime()-new Date(b.starts_at).getTime());
  const home={...((homeSettings?.content||{}) as Record<string,any>)};const footerLinks=Array.isArray(home.footer_links)?home.footer_links.filter((x:any)=>x&&typeof x.label==="string"&&typeof x.url==="string"&&/^https:\/\//i.test(x.url)):[];
  const pillars=defaultPillars.map((item,index)=>({...item,...(home.pillars?.[index]||{})}));
  const stages=defaultStages.map((item,index)=>({...item,...(home.stages?.[index]||{})}));
  const sectionOrder=(Array.isArray(home.section_order)?home.section_order:["courses","calendar","reviews","about","features","journey","cta"]) as string[];
  const sectionPosition=(key:string)=>({order:sectionOrder.indexOf(key)<0?99:sectionOrder.indexOf(key)});
  const visibleSections=(Array.isArray(home.visible_sections)?home.visible_sections:["courses","calendar","reviews","about","features","journey","cta"]) as string[];
  const hasCourseSelection=Array.isArray(home.featured_course_ids);
  const selectedCourseIds=hasCourseSelection?home.featured_course_ids as string[]:[];
  const courses=(publishedCourses||[]).filter((course:any)=>(hasCourseSelection?selectedCourseIds.includes(course.id):true)&&(!course.starts_at||new Date(course.starts_at).getTime()<=Date.now()||course.show_coming_soon===true)).sort((a:any,b:any)=>hasCourseSelection?selectedCourseIds.indexOf(a.id)-selectedCourseIds.indexOf(b.id):Number(b.featured)-Number(a.featured)).slice(0,8);
  return (
    <main className="min-h-screen overflow-hidden">
      <header className="site-header">
        <div className="container flex h-[82px] items-center justify-between gap-4">
          <Link href="/" className="brand-lockup">
            <span className="brand-mark"><BookOpen size={25} strokeWidth={1.8} /></span>
            <span><b>مِداد</b><small>يَسْرِي بِنُورِ الْيَقِين</small></span>
          </Link>
          <nav className="hidden items-center gap-8 text-sm font-semibold text-[#385647] md:flex">
            <a href="#about">عن مِداد</a><a href="#features">ماذا تجد هنا؟</a><a href="#journey">رحلتك التعليمية</a>
            <Link href="/courses">الدورات</Link><Link href="/initiatives">المبادرات</Link><Link href="/challenges">التحديات</Link><Link href="/announcements">الإعلانات</Link><Link href="/calendar">التقويم</Link><Link href="/library">المكتبة</Link><Link href="/faq">الأسئلة الشائعة</Link><Link href="/contact">تواصل معنا</Link>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/login" className="header-login">دخول الطلاب</Link>
            <Link href="/register" className="header-register hidden sm:inline-flex">إنشاء حساب</Link>
          </div>
        </div>
      </header>
      <nav className="mobile-quick-nav" aria-label="روابط مِداد السريعة"><Link href="/calendar">التقويم</Link><Link href="/courses">الدورات</Link><Link href="/initiatives">المبادرات</Link><Link href="/challenges">التحديات</Link><Link href="/announcements">الإعلانات</Link><Link href="/library">المكتبة</Link></nav>

      <section className="medad-hero">
        <div className="hero-ornament hero-ornament-one" /><div className="hero-ornament hero-ornament-two" />
        <div className="container relative z-10 grid items-center gap-12 py-20 md:grid-cols-[1.12fr_.88fr] md:py-28">
          <div className="max-w-2xl">
            <div className="hero-kicker"><Sparkles size={15}/> {home.hero_eyebrow||"مِنْ مَشْكَاةِ الْعِلْمِ… إِلَى سَعَةِ الْأَثَر"}</div>
            <h1>{home.hero_title||"هُنَا يَتَشَكَّلُ الْعِلْمُ، وَيَمْتَدُّ أَثَرُهُ."}</h1>
            <p className="hero-lead">{home.hero_description||"ليست المعرفة صفحاتٍ تُطوى؛ إنما بناءٌ يتدرّج، وبصيرةٌ تنمو، وعملٌ يترك في الحياة أثرًا. في مِداد تلتقي المسارات العلمية بالتعلّم المنظّم، وتجد كل خطوة موضعها."}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/courses" className="hero-primary">تصفّح الدورات <ArrowLeft size={18}/></Link>
              <Link href="/register" className="hero-secondary">ابدأ رحلتك <ArrowUpLeft size={17}/></Link>
            </div>
            <div className="hero-trust"><span><CheckCircle2 size={16}/> تجربة عربية من اليمين إلى اليسار</span><span><LockKeyhole size={16}/> حساب ومساحة خاصة بالطالب</span></div>
          </div>
          <div className="hero-showcase" aria-label="مكونات الرحلة التعليمية">
            <div className="showcase-top"><span className="showcase-dot"/><span className="showcase-dot"/><span className="showcase-dot"/><small>رِحْلَتُكَ فِي مِداد</small></div>
            <div className="showcase-heading"><span>مَعَالِمُ الرِّحْلَة</span><b>منهجٌ يقود إلى أثر</b></div>
            <div className="showcase-course"><span className="showcase-icon"><BookMarked size={22}/></span><div><b>مساراتٌ محكمة</b><small>مقرراتٌ متآلفة ومقاصد واضحة</small></div><ArrowLeft size={17}/></div>
            <div className="showcase-course"><span className="showcase-icon"><ListChecks size={22}/></span><div><b>تعلّمٌ يتبعه تطبيق</b><small>افهم، ومارِس، وتفقّد حصيلتك</small></div><ArrowLeft size={17}/></div>
            <div className="showcase-course"><span className="showcase-icon"><Award size={22}/></span><div><b>ثمرةٌ موثّقة</b><small>إنجازاتٌ تحفظها وسائل تحقق موثوقة</small></div><ArrowLeft size={17}/></div>
            <div className="showcase-foot"><span className="showcase-seal"><GraduationCap size={22}/></span><div><b>العِلْمُ رِفْعَةٌ بِالتَّدَرُّج</b><small>وَبِكُلِّ خُطْوَةٍ يَتَّسِعُ الْأَثَر</small></div></div>
          </div>
        </div>
        <div className="hero-bottom-line"/>
      </section>

      <div className="homepage-sections">{visibleSections.includes("courses")&&courses.length>0&&<div style={sectionPosition("courses")}><HomepageFeaturedCourses courses={courses} intervalSeconds={Number(home.carousel_interval_seconds)||6}/></div>}{visibleSections.includes("calendar")&&<div style={sectionPosition("calendar")}><HomepageCalendar items={calendarItems||[]}/></div>}{visibleSections.includes("reviews")&&<div style={sectionPosition("reviews")}><ReviewsMarquee reviews={reviews||[]} settings={reviewSettings||undefined}/></div>}

      {visibleSections.includes("about")&&<section id="about" style={sectionPosition("about")} className="container intro-section">
        <div className="section-eyebrow">مِنْ هُنَا تَبْدَأُ الرِّحْلَة</div>
        <h2>{home.about_title||"لَيْسَتْ مُجَرَّدَ مَنْصَّة؛ بَلْ بِيئَةٌ لِلنُّمُوِّ وَالْبِنَاءِ"}</h2>
        <p>{home.about_description||"نهيّئ للعلم طريقًا واضح المعالم: محتوى محرّر، ومسارات متآلفة، ومتابعة تحفظ سياق التعلّم، وأدوات تعين أهل العلم والعمل على إحكام ما يحملونه من رسالة."}</p>
      </section>}

      {visibleSections.includes("features")&&<section id="features" style={sectionPosition("features")} className="features-section">
        <div className="container">
          <div className="section-heading-row"><div><div className="section-eyebrow">{home.features_eyebrow||"مَاذَا تَجِدُ فِي مِداد؟"}</div><h2>{home.features_title||"تَفَاصِيلُ تَخْدِمُ الْغَايَة"}</h2></div><p>{home.features_description||"من أول الطريق إلى تمام الإنجاز؛ صُمّمت التفاصيل لتكون خادمةً للمعنى، لا عبئًا على صاحبه."}</p></div>
          <div className="feature-grid">{pillars.map((item, i) => { const Icon = item.icon; return <article className="feature-card" key={item.title}><div className="feature-card-top"><span className="feature-icon"><Icon size={22}/></span><span className="feature-number">0{i+1}</span></div><h3>{item.title}</h3><p>{item.text}</p></article>; })}</div>
        </div>
      </section>}

      {visibleSections.includes("journey")&&<section id="journey" style={sectionPosition("journey")} className="container journey-section">
        <div className="section-eyebrow">{home.journey_eyebrow||"خُطُوَاتٌ وَاضِحَة"}</div><h2>{home.journey_title||"مِنَ الْبِدَايَةِ إِلَى تَمَامِ الثَّمَرَة"}</h2>
        <div className="journey-grid">{stages.map((stage) => <article className="journey-step" key={stage.n}><span>{stage.n}</span><h3>{stage.title}</h3><p>{stage.text}</p></article>)}</div>
      </section>}

      {visibleSections.includes("cta")&&<section style={sectionPosition("cta")} className="container final-cta">
        <div className="cta-pattern"/><div className="relative z-10"><span className="section-eyebrow text-[#e9cf91]">مِداد | يَسْرِي بِنُورِ الْيَقِين</span><h2>{home.cta_title||"خُذْ مِنَ الْعِلْمِ نُورًا، وَاجْعَلْ لَهُ فِي الْعَمَلِ أَثَرًا."}</h2><p>{home.cta_description||"اختر مسارك، وأقبل على التعلّم، ودع لكل خطوةٍ أثرًا يُرى."}</p><div className="mt-7 flex flex-wrap gap-3"><Link href="/courses" className="cta-button">استكشف الدورات <ArrowLeft size={18}/></Link><Link href="/login" className="cta-link">دخول مساحة الطالب</Link></div></div>
      </section>}
      </div>

      <footer className="site-footer"><div className="container flex flex-col items-center justify-between gap-4 py-8 text-center sm:flex-row sm:text-right"><Link href="/" className="brand-lockup footer-brand"><span className="brand-mark"><BookOpen size={21}/></span><span><b>مِداد</b><small>يَسْرِي بِنُورِ الْيَقِين</small></span></Link><p>مِداد © {new Date().getFullYear()} — منصةٌ للعلم والبناء والأثر</p><div className="flex flex-wrap justify-center gap-4 text-xs sm:justify-end"><Link href="/courses">الدورات</Link><Link href="/initiatives">المبادرات</Link><Link href="/calendar">التقويم</Link><Link href="/library">المكتبة</Link><Link href="/faq">الأسئلة الشائعة</Link><Link href="/contact">تواصل معنا</Link><Link href="/login">تسجيل الدخول</Link><Link href="/register">إنشاء حساب</Link></div><FooterSocialLinks links={footerLinks}/></div></footer>
    </main>
  );
}
