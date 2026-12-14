import Link from "next/link";
import {requireStaffPermission} from "@/lib/admin-access";
import AdminFrame from "@/components/admin-frame";
import {Download,Users,GraduationCap,Award,BookOpen,FileSpreadsheet,CalendarDays,ClipboardList,Star,Megaphone} from "lucide-react";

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
  db.from("announcements").select("id",{count:"exact",head:true})
 ]);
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
  <section className="admin-panel mt-4"><div className="admin-panel-heading"><div><span className="section-eyebrow">ملفات قابلة للتنزيل</span><h2>تصدير البيانات</h2></div><span className="admin-panel-icon"><FileSpreadsheet size={20}/></span></div>
   <p className="admin-panel-desc">تُنشأ الملفات عند الطلب من أحدث البيانات. لا تتضمن كلمات مرور أو مفاتيح دخول أو عناوين البريد الإلكتروني لرسائل التواصل.</p>
   <div className="grid gap-3 md:grid-cols-2">{reports.map(r=>{const Icon=r.icon;return <article key={r.type} className="admin-shortcut"><span><Icon size={19}/></span><div><b>{r.title}</b><small>{r.description}</small></div><Link href={"/admin/reports/export?type="+r.type} className="admin-manage-link inline-flex items-center gap-2"><Download size={15}/> CSV</Link></article>})}</div>
  </section>
 </AdminFrame>;
}
