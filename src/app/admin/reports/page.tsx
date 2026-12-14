import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import AdminFrame from "@/components/admin-frame";
import {Download,Users,GraduationCap,Award,BookOpen,FileSpreadsheet} from "lucide-react";

export default async function AdminReports(){
 const db=await createClient();
 const {data:{user}}=await db.auth.getUser();
 if(!user)redirect("/login");
 const {data:profile}=await db.from("profiles").select("role").eq("id",user.id).single();
 if(profile?.role!=="admin")redirect("/dashboard");
 const [{count:students},{count:enrollments},{count:certificates},{count:courses}]=await Promise.all([
  db.from("profiles").select("id",{count:"exact",head:true}).eq("role","member"),
  db.from("enrollments").select("id",{count:"exact",head:true}),
  db.from("certificates").select("id",{count:"exact",head:true}),
  db.from("courses").select("id",{count:"exact",head:true})
 ]);
 const reports=[
  {type:"students",title:"تقرير الطلاب",description:"بيانات الحسابات والأدوار وتاريخ إنشاء الحساب.",count:students||0,icon:Users},
  {type:"enrollments",title:"تقرير التسجيلات",description:"سجلات الالتحاق بالدورات وحالات التسجيل.",count:enrollments||0,icon:GraduationCap},
  {type:"certificates",title:"تقرير الشهادات",description:"أرقام الشهادات وأنواعها وتواريخ الإصدار والإلغاء.",count:certificates||0,icon:Award},
  {type:"courses",title:"تقرير الدورات",description:"بيانات البرامج والتصنيفات وحالة النشر والتسجيل.",count:courses||0,icon:BookOpen}
 ];
 return <AdminFrame title="التقارير والتصدير" description="استخرج نسخة CSV من بيانات المنصة، وافتحها في Excel أو Google Sheets.">
  <div className="admin-stat-grid">{reports.map((r)=>{const Icon=r.icon;return <article key={r.type} className="admin-stat-card"><span className="admin-stat-icon"><Icon size={21}/></span><div><small>{r.title}</small><b>{r.count}</b><span>سجل في قاعدة البيانات</span></div></article>})}</div>
  <section className="admin-panel mt-4"><div className="admin-panel-heading"><div><span className="section-eyebrow">ملفات قابلة للتنزيل</span><h2>تصدير البيانات</h2></div><span className="admin-panel-icon"><FileSpreadsheet size={20}/></span></div>
   <p className="admin-panel-desc">كل ملف يُنشأ عند الطلب من أحدث البيانات، مع ترميز عربي مناسب، ولا يتضمن كلمات مرور أو مفاتيح دخول.</p>
   <div className="grid gap-3 md:grid-cols-2">{reports.map((r)=>{const Icon=r.icon;return <article key={r.type} className="admin-shortcut"><span><Icon size={19}/></span><div><b>{r.title}</b><small>{r.description}</small></div><Link href={"/admin/reports/export?type="+r.type} className="admin-manage-link inline-flex items-center gap-2"><Download size={15}/> CSV</Link></article>})}</div>
  </section>
 </AdminFrame>;
}
