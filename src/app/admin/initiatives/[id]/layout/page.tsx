import Link from "next/link";
import {notFound} from "next/navigation";
import AdminFrame from "@/components/admin-frame";
import {requireStaffPermission} from "@/lib/admin-access";
import InitiativeLayoutEditor from "./initiative-layout-editor";
import {saveInitiativePageLayout} from "./actions";
const commonSections=[{"key":"cover","label":"صورة المبادرة"},{"key":"welcome","label":"عنوان المبادرة ووصفها"},{"key":"join_date","label":"تاريخ الانضمام"},{"key":"certificate","label":"الشهادة"},{"key":"calendar_links","label":"روابط التقويم"},{"key":"stats","label":"إحصاءات المشاركة"},{"key":"checkin","label":"المتابعة اليومية"},{"key":"activity_log","label":"سجل الإنجازات"},{"key":"points_board","label":"سجل نقاط المشاركين"}];
const nightlySections=[{"key":"hero","label":"الآية الافتتاحية والواجهة"},{"key":"cover","label":"صورة المبادرة"},{"key":"welcome","label":"عنوان المبادرة ووصفها"},{"key":"join_date","label":"تاريخ الانضمام"},{"key":"certificate","label":"الشهادة"},{"key":"calendar_links","label":"روابط التقويم"},{"key":"stats","label":"إحصاءات القيام والآيات"},{"key":"checkin","label":"تسجيل القيام اليومي"},{"key":"nightly_schedule","label":"جدول القيام"},{"key":"harvest","label":"الحصاد المرحلي والعام"},{"key":"activity_log","label":"سجل الإنجازات"},{"key":"points_board","label":"سجل نقاط المشاركين"}];
export default async function InitiativePageLayout({params}:{params:Promise<{id:string}>}){
 const {id}=await params;const {db}=await requireStaffPermission("manage_initiatives");
 const [{data:initiative},{data:settings}]=await Promise.all([
  db.from("initiatives").select("id,title,tracking_mode").eq("id",id).maybeSingle(),
  db.from("initiative_page_settings").select("section_order,hidden_sections,theme").eq("initiative_id",id).maybeSingle()
 ]);
 if(!initiative)notFound();
 const sections=initiative.tracking_mode==="nightly"?nightlySections:commonSections;
 const action=async(form:FormData)=>{"use server";await saveInitiativePageLayout(id,form);};
 return <AdminFrame title="إدارة صفحة المبادرة" description="تحكم في ترتيب أقسام المبادرة وإظهارها أو إخفائها.">
  <div className="mb-4"><Link href="/admin/initiatives" className="student-more">العودة إلى إدارة المبادرات</Link></div>
  <section className="admin-panel"><div className="admin-panel-heading"><div><span className="section-eyebrow">صلاحيات إدارة الصفحة</span><h2>{initiative.title}</h2><p className="mt-2 text-xs leading-6 text-stone-500">غيّر موضع جدول القيام والتقويم والحصاد والتسجيل وسائر الأقسام. الإعدادات تطبّق على صفحة المبادرة للمشاركين.</p></div><span className="admin-status published">تحكم كامل</span></div>
   <InitiativeLayoutEditor sections={sections} initialOrder={settings?.section_order||sections.map((s:any)=>s.key)} hiddenSections={settings?.hidden_sections||[]} theme={settings?.theme||"olive"} saveAction={action}/>
  </section>
 </AdminFrame>;
}
