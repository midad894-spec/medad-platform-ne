import AdminFrame from "@/components/admin-frame";
import {requireStaffPermission} from "@/lib/admin-access";
import {saveStudentDashboardOrder} from "./actions";
import DashboardOrderEditor from "./dashboard-order-editor";
import {STUDENT_DASHBOARD_SECTIONS} from "@/lib/student-dashboard-sections";

const sections=STUDENT_DASHBOARD_SECTIONS;
export default async function StudentDashboardLayout(){
 const {db}=await requireStaffPermission("manage_dashboard_layout");
 const {data}=await db.from("student_dashboard_settings").select("section_order,points_visible,hidden_sections").eq("id",true).maybeSingle();
 const order=(data?.section_order as string[]|undefined)||sections.map(x=>x.key);
 return <AdminFrame title="ترتيب لوحة الطالب" description="تحكم في ترتيب جميع أقسام لوحة الطالب، ويظهر الترتيب الجديد لكل الطلاب.">
  <section className="admin-panel">
   <div className="admin-panel-heading"><div><span className="section-eyebrow">تخصيص مساحة الطالب</span><h2>ترتيب الأقسام</h2></div><span className="admin-status published">{sections.length} قسمًا</span></div>
   <DashboardOrderEditor sections={sections.map(({key,label})=>({key,label}))} initialOrder={order} hiddenSections={[...((data?.hidden_sections as string[]|null)||[]),...(data?.points_visible===false?["points"]:[])]} saveAction={saveStudentDashboardOrder}/>
  </section>
 </AdminFrame>;
}
