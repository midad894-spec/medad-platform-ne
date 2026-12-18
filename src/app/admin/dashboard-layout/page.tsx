import AdminFrame from "@/components/admin-frame";
import {requireRootAdmin} from "@/lib/admin-access";
import {saveStudentDashboardOrder} from "./actions";

const sections=[
 ["welcome","الترحيب والتعريف"],
 ["calendar","التقويم"],
 ["reviews","آراء المستخدمين"],
 ["quizzes","الاختبارات"],
 ["stats","ملخص الإحصاءات"],
 ["admin_leaderboard","لوحة الصدارة (للمدير)"],
 ["points","سجل النقاط"],
 ["tasks_projects","المهام والمشروعات"],
 ["announcements_initiatives","الإعلانات والمبادرات"],
 ["courses_certificates","الدورات والشهادات"]
] as const;
export default async function StudentDashboardLayout(){
 const {db}=await requireRootAdmin();
 const {data}=await db.from("student_dashboard_settings").select("section_order").eq("id",true).maybeSingle();
 const order=(data?.section_order as string[]|undefined)||sections.map(x=>x[0]);
 return <AdminFrame title="ترتيب لوحة الطالب" description="تحكم في ترتيب جميع أقسام لوحة الطالب، ويظهر الترتيب الجديد لكل الطلاب.">
  <section className="admin-panel">
   <div className="admin-panel-heading"><div><span className="section-eyebrow">تخصيص مساحة الطالب</span><h2>ترتيب الأقسام</h2></div><span className="admin-status published">10 أقسام</span></div>
   <p className="admin-panel-desc">اكتب رقمًا من 1 إلى 10 أمام كل قسم. الرقم الأصغر يظهر أولًا. يجب أن يكون لكل قسم رقم مستقل.</p>
   <form action={saveStudentDashboardOrder} className="dashboard-order-form">
    {sections.map(([key,label])=><label key={key}><span>{label}</span><input type="number" name={key} min="1" max="10" required defaultValue={order.indexOf(key)+1}/></label>)}
    <button type="submit">حفظ ترتيب لوحة الطالب</button>
   </form>
  </section>
 </AdminFrame>;
}
