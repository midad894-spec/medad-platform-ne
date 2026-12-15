import Link from "next/link";
import {requireStaffPermission} from "@/lib/admin-access";
import AdminFrame from "@/components/admin-frame";
import {Download,Users,GraduationCap,Award,BookOpen,FileSpreadsheet,CalendarDays,ClipboardList,Star,Megaphone,CheckCircle2,TrendingUp,Target} from "lucide-react";

export default async function AdminReports(){
 const {db}=await requireStaffPermission("view_reports");
 const counts=await Promise.all([
  db.from("profiles").select("id",{count:"exact",head:true}).eq("role","member"),
  db.from("enrollments").select("id",{count:"exact",head:true}),
  db.from("certificates").select("id",{count:"exact",head:true}),
  db.from("courses").select("id",{count:"exact",head:true}),
  db.from("initiatives").select("id",{count:"exact",head:true}),
  db.from("tasks").select("id",{count:"exact",head:true}),
  db.from("projects").select("id",{count:"exact",head:true}),
  db.from("events").select("id",{count:"exact",head:true}),
  db.from("points_ledger").select("id",{count:"exact",head:true}),
  db.from("weekly_challenges").select("id",{count:"exact",head:true}),
  db.from("challenge_participations").select("id",{count:"exact",head:true}),
  db.from("committee_members").select("id",{count:"exact",head:true}),
  db.from("announcements").select("id",{count:"exact",head:true}),
  db.from("enrollments").select("id",{count:"exact",head:true}).eq("status","active"),
  db.from("enrollments").select("id",{count:"exact",head:true}).eq("status","completed"),
  db.from("courses").select("id",{count:"exact",head:true}).eq("published",true),
  db.from("tasks").select("id",{count:"exact",head:true}).eq("status","done"),
  db.from("tasks").select("id",{count:"exact",head:true}).in("status",["open","in_progress"]),
  db.from("weekly_challenges").select("id",{count:"exact",head:true}).eq("is_published",true),
  db.from("certificates").select("id",{count:"exact",head:true}).is("revoked_at",null)
 ]);
 const activeEnrollments=counts[13].count||0;
 const completedEnrollments=counts[14].count||0;
 const publishedCourses=counts[15].count||0;
 const doneTasks=counts[16].count||0;
 const pendingTasks=counts[17].count||0;
 const publishedChallenges=counts[18].count||0;
 const validCertificates=counts[19].count||0;
 const since=new Date();since.setDate(1);since.setHours(0,0,0,0);since.setMonth(since.getMonth()-5);const sinceIso=since.toISOString();
 const [{data:leaderboard},{data:recentEnrollments},{data:recentCertificates},{data:recentPoints}]=await Promise.all([
  db.from("admin_points_leaderboard").select("user_id,full_name,total_points,awards_count").order("total_points",{ascending:false}).limit(10),
  db.from("enrollments").select("created_at").gte("created_at",sinceIso),
  db.from("certificates").select("issued_at").gte("issued_at",sinceIso),
  db.from("points_ledger").select("created_at,points").gte("created_at",sinceIso)
 ]);
 const months=Array.from({length:6},(_,i)=>{const d=new Date();d.setDate(1);d.setHours(0,0,0,0);d.setMonth(d.getMonth()-5+i);return {key:d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0"),label:d.toLocaleDateString("ar",{month:"short"})};});
 const keyOf=(value:string)=>{const d=new Date(value);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0");};
 const monthly=months.map(m=>({...m,enrollments:(recentEnrollments||[]).filter(x=>keyOf(x.created_at)===m.key).length,certificates:(recentCertificates||[]).filter(x=>keyOf(x.issued_at)===m.key).length,points:(recentPoints||[]).filter(x=>keyOf(x.created_at)===m.key).reduce((n,x)=>n+(x.points||0),0)}));
 const maxEnrollments=Math.max(1,...monthly.map(x=>x.enrollments)),maxCertificates=Math.max(1,...monthly.map(x=>x.certificates)),maxPoints=Math.max(1,...monthly.map(x=>x.points));

 const enrollmentBase=activeEnrollments+completedEnrollments;
 const taskBase=doneTasks+pendingTasks;
 const enrollmentRate=enrollmentBase?Math.round(completedEnrollments/enrollmentBase*100):0;
 const taskRate=taskBase?Math.round(doneTasks/taskBase*100):0;
 const reports=[
  {type:"students",title:"الطلاب",description:"الحسابات الطلابية وأسماء أصحابها.",count:counts[0].count||0,icon:Users},
  {type:"enrollments",title:"التسجيلات",description:"التحاقات الطلاب بالدورات وحالاتها.",count:counts[1].count||0,icon:GraduationCap},
  {type:"certificates",title:"الشهادات",description:"أرقام الشهادات والإصدار والإلغاء.",count:counts[2].count||0,icon:Award},
  {type:"courses",title:"الدورات",description:"البرامج والتصنيفات وحالة النشر.",count:counts[3].count||0,icon:BookOpen},
  {type:"initiatives",title:"المبادرات",description:"حالة المبادرات ومواعيدها.",count:counts[4].count||0,icon:CalendarDays},
  {type:"tasks",title:"المهام",description:"المهام والمسؤولون والمواعيد والأولويات.",count:counts[5].count||0,icon:ClipboardList},
  {type:"projects",title:"المشروعات",description:"المشروعات وحالاتها ومدد تنفيذها.",count:counts[6].count||0,icon:ClipboardList},
  {type:"events",title:"التقويم",description:"المواعيد العامة ومواعيد اللجان.",count:counts[7].count||0,icon:CalendarDays},
  {type:"points",title:"سجل النقاط",description:"عمليات منح النقاط وأسبابها.",count:counts[8].count||0,icon:Star},
  {type:"challenges",title:"التحديات",description:"الأهداف والفترات والنقاط المحددة.",count:counts[9].count||0,icon:Star},
  {type:"challenge_participations",title:"مشاركات التحديات",description:"تقدم الأعضاء وحالات الإتمام.",count:counts[10].count||0,icon:Users},
  {type:"committee_members",title:"أعضاء اللجان",description:"عضويات اللجان وصفات الأعضاء.",count:counts[11].count||0,icon:Users},
  {type:"announcements",title:"الإعلانات",description:"عناوين الإعلانات وحالة نشرها.",count:counts[12].count||0,icon:Megaphone}
 ];
 return <AdminFrame title="التقارير والتصدير" description="تقارير تشغيلية وتعليمية قابلة للتنزيل بصيغة CSV، بترميز عربي متوافق مع الجداول الإلكترونية.">
  <div className="admin-stat-grid">{reports.map(r=>{const Icon=r.icon;return <article key={r.type} className="admin-stat-card"><span className="admin-stat-icon"><Icon size={21}/></span><div><small>{r.title}</small><b>{r.count}</b><span>سجل في قاعدة البيانات</span></div></article>})}</div>
  <section className="admin-panel mt-4"><div className="admin-panel-heading"><div><span className="section-eyebrow">قراءة الأداء</span><h2>مؤشرات التعليم والتشغيل</h2></div><span className="admin-panel-icon"><TrendingUp size={20}/></span></div>
   <p className="admin-panel-desc">تُحتسب المؤشرات من السجلات الفعلية، وتُستبعد المهام الملغاة من معدل الإنجاز والتسجيلات الملغاة من معدل إتمام الدورات.</p>
   <div className="admin-stat-grid">
    <article className="admin-stat-card"><span className="admin-stat-icon"><GraduationCap size={21}/></span><div><small>تسجيلات نشطة</small><b>{activeEnrollments}</b><span>التحاقات قيد الدراسة</span></div></article>
    <article className="admin-stat-card"><span className="admin-stat-icon"><CheckCircle2 size={21}/></span><div><small>إتمام الدورات</small><b>{enrollmentRate}%</b><span>{completedEnrollments} مكتملة من {enrollmentBase} تسجيل غير ملغى</span></div></article>
    <article className="admin-stat-card"><span className="admin-stat-icon"><ClipboardList size={21}/></span><div><small>إنجاز المهام</small><b>{taskRate}%</b><span>{doneTasks} منجزة · {pendingTasks} مفتوحة أو جارية</span></div></article>
    <article className="admin-stat-card"><span className="admin-stat-icon"><BookOpen size={21}/></span><div><small>دورات منشورة</small><b>{publishedCourses}</b><span>متاحة للطلاب</span></div></article>
    <article className="admin-stat-card"><span className="admin-stat-icon"><Target size={21}/></span><div><small>تحديات منشورة</small><b>{publishedChallenges}</b><span>تحديات ظاهرة للأعضاء</span></div></article>
    <article className="admin-stat-card"><span className="admin-stat-icon"><Award size={21}/></span><div><small>شهادات سارية</small><b>{validCertificates}</b><span>غير ملغاة</span></div></article>
   </div>
  </section>
  <section className="admin-panel mt-4"><div className="admin-panel-heading"><div><span className="section-eyebrow">الحركة خلال آخر ستة أشهر</span><h2>النشاط الشهري</h2></div><span className="admin-panel-icon"><TrendingUp size={20}/></span></div>
   <p className="admin-panel-desc">تسجيلات الدورات والشهادات الصادرة والنقاط الممنوحة، بحسب تاريخ كل سجل.</p>
   <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{monthly.map(m=><article key={m.key} className="admin-shortcut"><div className="w-full"><b>{m.label}</b><div className="mt-3 space-y-3"><div><div className="mb-1 flex justify-between text-xs"><span>تسجيلات</span><strong>{m.enrollments}</strong></div><div className="h-2 overflow-hidden rounded-full bg-[#e8e2d4]"><div className="h-full rounded-full bg-[#41694a]" style={{width:(m.enrollments/maxEnrollments*100)+"%"}}/></div></div><div><div className="mb-1 flex justify-between text-xs"><span>شهادات</span><strong>{m.certificates}</strong></div><div className="h-2 overflow-hidden rounded-full bg-[#e8e2d4]"><div className="h-full rounded-full bg-[#b18a48]" style={{width:(m.certificates/maxCertificates*100)+"%"}}/></div></div><div><div className="mb-1 flex justify-between text-xs"><span>نقاط ممنوحة</span><strong>{m.points}</strong></div><div className="h-2 overflow-hidden rounded-full bg-[#e8e2d4]"><div className="h-full rounded-full bg-[#8c7652]" style={{width:(m.points/maxPoints*100)+"%"}}/></div></div></div></div></article>)}</div>
  </section>
  <section className="admin-panel mt-4"><div className="admin-panel-heading"><div><span className="section-eyebrow">الإنجاز والتحفيز</span><h2>لوحة صدارة النقاط</h2></div><span className="admin-panel-icon"><Star size={20}/></span></div>
   <p className="admin-panel-desc">ترتيب الأعضاء وفق مجموع النقاط المسجلة، دون إظهار تفاصيل شخصية أو بيانات دخول.</p>
   {leaderboard?.length?<div className="space-y-2">{leaderboard.map((entry:any,index:number)=><article key={entry.user_id} className="admin-course-row"><span className="admin-course-symbol font-bold">{index+1}</span><div className="admin-course-info"><b>{entry.full_name||"عضو مِداد"}</b><small>{entry.awards_count} عملية منح</small></div><strong className="text-[#41694a]">{entry.total_points} نقطة</strong></article>)}</div>:<div className="admin-empty">لم تُسجَّل نقاط بعد.</div>}
  </section>
  <section className="admin-panel mt-4"><div className="admin-panel-heading"><div><span className="section-eyebrow">ملفات قابلة للتنزيل</span><h2>تصدير البيانات</h2></div><span className="admin-panel-icon"><FileSpreadsheet size={20}/></span></div>
   <p className="admin-panel-desc">تُنشأ الملفات عند الطلب من أحدث البيانات. لا تتضمن كلمات مرور أو مفاتيح دخول أو عناوين البريد الإلكتروني لرسائل التواصل.</p>
   <div className="grid gap-3 md:grid-cols-2">{reports.map(r=>{const Icon=r.icon;return <article key={r.type} className="admin-shortcut"><span><Icon size={19}/></span><div><b>{r.title}</b><small>{r.description}</small></div><Link href={"/admin/reports/export?type="+r.type} className="admin-manage-link inline-flex items-center gap-2"><Download size={15}/> CSV</Link></article>})}</div>
  </section>
 </AdminFrame>;
}
