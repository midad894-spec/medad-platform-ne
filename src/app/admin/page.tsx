import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {ArrowLeft,Award,BookOpen,CalendarDays,GraduationCap,Users,Megaphone,ClipboardList,Star,Bell,FileSpreadsheet,ShieldCheck,ClipboardCheck,MessageCircle,Activity,PanelsTopLeft,Settings2,CalendarHeart,HelpCircle,LayoutDashboard} from "lucide-react";
import AdminNavigation from "@/components/admin-navigation";

const groups=[
 {eyebrow:"إدارة التعلّم",title:"الدورات والطلاب",description:"إدارة رحلة الطالب التعليمية من التسجيل حتى الإنجاز والشهادة.",items:[
  {href:"/admin/courses",title:"الدورات",description:"إنشاء الدورات وتنظيم المحتوى والمواعيد.",icon:BookOpen},
  {href:"/admin/quizzes",title:"الاختبارات",description:"بناء الاختبارات وربطها بالدورات.",icon:ClipboardCheck},
  {href:"/admin/students",title:"الطلاب",description:"ملفات الطلاب والبحث ومتابعة الحسابات.",icon:Users},
  {href:"/admin/enrollments",title:"التسجيلات",description:"طلبات الالتحاق وحالات التسجيل.",icon:GraduationCap},
  {href:"/admin/course-progress",title:"إنجاز الطلاب",description:"متابعة تقدم كل طالب في الدورات والمبادرات.",icon:Activity},
  {href:"/admin/certificates",title:"الشهادات",description:"الشهادات اليدوية والآلية والتحقق منها.",icon:Award}
 ]},
 {eyebrow:"البرامج والأنشطة",title:"المبادرات والفعاليات",description:"إدارة البرامج الموسمية والأنشطة والمناسبات الإيمانية.",items:[
  {href:"/admin/initiatives",title:"المبادرات",description:"إنشاء المبادرات ومتابعة المشاركين.",icon:CalendarDays},
  {href:"/admin/activities",title:"مساحة الأنشطة",description:"تنظيم الأنشطة ومساحات التفاعل.",icon:Activity},
  {href:"/admin/occasions",title:"المناسبات الإيمانية",description:"تفعيل زينة المناسبات وإعداداتها.",icon:CalendarHeart}
 ]},
 {eyebrow:"المجتمع والتواصل",title:"التواصل مع الأعضاء",description:"إدارة الرسائل والتنويهات وآراء مجتمع مِداد.",items:[
  {href:"/admin/announcements",title:"الإعلانات",description:"نشر الأخبار والتنويهات العامة.",icon:Megaphone},
  {href:"/admin/notifications",title:"مركز الإشعارات",description:"إرسال إشعار عام أو موجه لعضو.",icon:Bell},
  {href:"/admin/support",title:"الدعم والتواصل",description:"متابعة استفسارات الأعضاء وطلبات المساعدة.",icon:HelpCircle},
  {href:"/admin/reviews",title:"آراء المستخدمين",description:"إدارة المراجعات وعرضها للزوار.",icon:MessageCircle}
 ]},
 {eyebrow:"الإدارة والتشغيل",title:"تنظيم العمل",description:"متابعة فرق العمل والمواعيد ومؤشرات المنصة.",items:[
  {href:"/admin/operations",title:"اللجان والمهام والتقويم",description:"توزيع المسؤوليات ومتابعة التنفيذ.",icon:ClipboardList},
  {href:"/admin/reports",title:"التقارير والتصدير",description:"استخراج تقارير الدورات والطلاب والشهادات.",icon:FileSpreadsheet}
 ]},
 {eyebrow:"التحكم والتخصيص",title:"إعدادات المنصة",description:"تخصيص تجربة الزوار والطلاب وإدارة صلاحيات الفريق.",items:[
  {href:"/admin/homepage",title:"الصفحة الرئيسية",description:"تحرير محتوى الواجهة العامة وترتيب أقسامها.",icon:PanelsTopLeft},
  {href:"/admin/dashboard-layout",title:"لوحة الطالب",description:"ترتيب أقسام لوحة الطالب والتحكم في ظهورها.",icon:Settings2},
  {href:"/admin/staff-access",title:"صلاحيات المشرفين",description:"توزيع صلاحيات فريق الإدارة ومراجعتها.",icon:ShieldCheck}
 ]}
];
function ActionCard({item}:{item:(typeof groups)[number]["items"][number]}){
 const Icon=item.icon;
 return <Link href={item.href} className="admin-hub-card"><span className="admin-hub-icon"><Icon size={19}/></span><span className="admin-hub-copy"><b>{item.title}</b><small>{item.description}</small></span><ArrowLeft className="admin-hub-arrow" size={16}/></Link>;
}
export default async function Admin(){
 const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)redirect("/login");
 const {data:profile}=await db.from("profiles").select("role,full_name").eq("id",user.id).single();if(profile?.role!=="admin")redirect("/dashboard");
 const [{data:courses},{count:students},{count:certificates},{count:enrollments},{count:initiatives},{count:announcements},{count:tasks},{count:projects},{count:challenges}]=await Promise.all([
  db.from("courses").select("id,title,published,enrollment_open,created_at").order("created_at",{ascending:false}),
  db.from("profiles").select("id",{count:"exact",head:true}).eq("role","member"),
  db.from("certificates").select("id",{count:"exact",head:true}),
  db.from("enrollments").select("id",{count:"exact",head:true}),
  db.from("initiatives").select("id",{count:"exact",head:true}),
  db.from("announcements").select("id",{count:"exact",head:true}),
  db.from("tasks").select("id",{count:"exact",head:true}),
  db.from("projects").select("id",{count:"exact",head:true}),
  db.from("weekly_challenges").select("id",{count:"exact",head:true})
 ]);
 const stats=[
  {label:"الطلاب",value:students||0,note:"الحسابات المسجلة",icon:Users},
  {label:"الدورات",value:courses?.length||0,note:(courses?.filter(c=>c.published).length||0)+" منشورة",icon:BookOpen},
  {label:"التسجيلات",value:enrollments||0,note:"التحاقات الطلاب",icon:GraduationCap},
  {label:"الشهادات",value:certificates||0,note:"الشهادات الصادرة",icon:Award},
  {label:"المبادرات",value:initiatives||0,note:"مبادرات مسجلة",icon:CalendarDays},
  {label:"الإعلانات",value:announcements||0,note:"تنويهات منشورة",icon:Megaphone},
  {label:"المهام",value:tasks||0,note:"مهام العمل",icon:ClipboardList},
  {label:"المشروعات",value:projects||0,note:"مشروعات مِداد",icon:PanelsTopLeft},
  {label:"التحديات",value:challenges||0,note:"تحديات منشأة",icon:Star}
 ];
 return <main className="admin-shell min-h-screen"><header className="admin-topbar"><div className="container flex h-[76px] items-center justify-between"><Link href="/" target="_blank" rel="noopener noreferrer" className="brand-lockup"><span className="brand-mark"><BookOpen size={23}/></span><span><b>مِداد</b><small>إدارة المنصة</small></span></Link><div className="flex items-center gap-3"><span className="hidden text-xs text-stone-500 sm:inline">{profile?.full_name||"مدير المنصة"}</span><Link href="/" target="_blank" rel="noopener noreferrer" className="admin-view-site">عرض الموقع <ArrowLeft size={15}/></Link></div></div></header>
 <div className="container admin-layout"><AdminNavigation isAdmin={true} permissions={[]}/><div className="admin-main">
  <div className="admin-page-heading admin-hub-heading"><div><div className="section-eyebrow">مَرْحَبًا بِكَ فِي مِداد</div><h1>مركز إدارة المنصة</h1><p>كل أدوات الإدارة مرتبة في مساحات واضحة؛ اختر القسم الذي تريد العمل عليه.</p></div><div className="admin-date-chip"><span className="admin-live-dot"/> مساحة الإدارة</div></div>
  <section className="admin-overview-block"><div className="admin-section-title"><div><span className="section-eyebrow">نظرة عامة</span><h2>مؤشرات مِداد</h2></div><span>تتحدث من بيانات المنصة</span></div><div className="admin-stat-grid admin-hub-stats">{stats.map((stat)=>{const Icon=stat.icon;return <article key={stat.label} className="admin-stat-card"><span className="admin-stat-icon"><Icon size={20}/></span><div><small>{stat.label}</small><b>{stat.value}</b><span>{stat.note}</span></div></article>})}</div></section>
  <div className="admin-hub-groups">{groups.map((group,index)=><section key={group.title} className="admin-hub-section"><div className="admin-section-title"><div><span className="section-eyebrow">{group.eyebrow}</span><h2>{group.title}</h2></div><span>{String(index+1).padStart(2,"0")}</span></div><p className="admin-hub-description">{group.description}</p><div className="admin-hub-grid">{group.items.map(item=><ActionCard key={item.href} item={item}/>)}</div></section>)}</div>
  <p className="admin-footnote">مِداد — مساحةٌ لتنظيم العلم ومتابعة أثره.</p>
 </div></div></main>;
}
