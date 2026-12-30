import AdminFrame from "@/components/admin-frame";
import {requireStaffPermission} from "@/lib/admin-access";
import {saveStudentDashboardOrder} from "./actions";
import DashboardOrderEditor from "./dashboard-order-editor";

const sections=[
 ["welcome","الترحيب والتعريف"],
 ["stats","ملخص الإحصاءات"],
 ["quick_actions","الاختصارات السريعة"],
 ["today_schedule","جدول اليوم"],
 ["initiatives","مساحة المبادرات"],
 ["calendar","التقويم"],
 ["reviews","آراء المستخدمين"],
 ["activities","أنشطة مِداد"],
 ["admin_leaderboard","لوحة الصدارة (للمدير)"],
 ["points","سجل النقاط"],
 ["tasks_projects","المهام والمشروعات"],
 ["announcements","الإعلانات والتنويهات"],
 ["courses_certificates","الدورات والشهادات"]
] as const;
export default async function StudentDashboardLayout(){
 const {db}=await requireStaffPermission("manage_dashboard_layout");
 const {data}=await db.from("student_dashboard_settings").select("section_order,points_visible").eq("id",true).maybeSingle();
 const order=(data?.section_order as string[]|undefined)||sections.map(x=>x[0]);
 return <AdminFrame title="ترتيب لوحة الطالب" description="تحكم في ترتيب جميع أقسام لوحة الطالب، ويظهر الترتيب الجديد لكل الطلاب.">
  <section className="admin-panel">
   <div className="admin-panel-heading"><div><span className="section-eyebrow">تخصيص مساحة الطالب</span><h2>ترتيب الأقسام</h2></div><span className="admin-status published">13 قسمًا</span></div>
   <DashboardOrderEditor sections={sections.map(([key,label])=>({key,label}))} initialOrder={order} saveAction={saveStudentDashboardOrder} pointsVisible={data?.points_visible!==false}/>
  </section>
 </AdminFrame>;
}
