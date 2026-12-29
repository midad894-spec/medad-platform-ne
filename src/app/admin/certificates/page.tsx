import Link from "next/link";
import {requireStaffPermission} from "@/lib/admin-access";
import {issueManual,revokeCertificate,createTemplate,setTemplateActive,deleteTemplate,saveGlobalCertificateSchedule} from "./actions";
import CertificateTemplateEditor from "./template-editor";
import {Award} from "lucide-react";
import AdminFrame from "@/components/admin-frame";

export default async function CertificatesAdmin(){
 const {db}=await requireStaffPermission("manage_certificates");
 const [{data:students},{data:courses},{data:initiatives},{data:certs},{data:templates},{data:releaseSetting}]=await Promise.all([
  db.from("profiles").select("id,full_name").eq("role","member").order("full_name"),
  db.from("courses").select("id,title").order("title"),
  db.from("initiatives").select("id,title").order("title"),
  db.from("certificates").select("id,student_id,certificate_number,issue_type,issued_at,revoked_at,profiles!certificates_student_id_fkey(full_name),courses(title),initiatives(title)").order("issued_at",{ascending:false}).limit(100),
  db.from("certificate_templates").select("id,title,active,min_quiz_score,background_path,layout,course_id,initiative_id,issue_mode,available_at").order("created_at",{ascending:false}),
  db.from("certificate_release_settings").select("release_at").eq("id",true).maybeSingle()
 ]);
 return <AdminFrame title="إدارة الشهادات" description="قوالب الشهادات وإصداراتها اليدوية والآلية وسجل التحقق.">
  <nav className="admin-panel flex flex-wrap gap-2" aria-label="أقسام الشهادات"><a className="admin-toggle-button" href="#manual-certificates">إصدار يدوي</a><a className="admin-toggle-button" href="#certificate-templates">القوالب والآلية</a><a className="admin-toggle-button" href="#certificate-archive">سجل الشهادات</a><Link className="admin-toggle-button" href="/dashboard">شهادات الطلاب</Link></nav>
  <section id="global-certificate-schedule" className="admin-panel mt-4">
   <div className="admin-panel-heading"><div><span className="section-eyebrow">موعد موحّد</span><h2>جدولة إصدار الشهادات</h2><p className="admin-panel-desc">يُطبّق الموعد على القوالب الآلية والشهادات اليدوية الجديدة. عند حلول الموعد تظهر الشهادات لمن استوفى شروط الاستحقاق فقط، ويبقى غير المستوفي دون شهادة حتى يُكمل المطلوب.</p></div></div>
   <form action={saveGlobalCertificateSchedule} className="admin-course-form">
    <label>موعد الإتاحة العام<input name="release_at" type="datetime-local" defaultValue={releaseSetting?.release_at?new Date(new Date(releaseSetting.release_at).getTime()+3*60*60*1000).toISOString().slice(0,16):""}/><small className="text-xs text-stone-500">التوقيت حسب الدوحة. اتركه فارغًا للإصدار دون موعد موحّد.</small></label>
    <button type="submit">حفظ موعد الإصدار العام</button>
   </form>
  </section>
  <section id="certificate-preview" className="admin-panel mt-4">
   <div className="admin-panel-heading"><div><span className="section-eyebrow">مراجعة اختيارية</span><h2>معاينة شهادات الدورات</h2><p className="admin-panel-desc">اختر دورة أو أكثر لمراجعة شكل الشهادة وموضع الاسم وبيانات الدورة قبل موعد الإصدار. المعاينة لا تصدر شهادة ولا تغيّر بيانات الطلاب.</p></div></div>
   <form action="/admin/certificates/preview" method="get" className="admin-course-form">
    <label>الدورات المراد معاينتها<select name="course_id" multiple size={Math.min(Math.max(courses?.length||1,3),8)} className="min-h-28">{courses?.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select><small className="text-xs text-stone-500">يمكن تحديد أكثر من دورة بالضغط المطوّل على الهاتف أو باستخدام Ctrl على الحاسوب.</small></label>
    <button type="submit">فتح المعاينة</button>
   </form>
  </section>
  <section id="manual-certificates" className="admin-panel">
   <div className="admin-panel-heading"><div><span className="section-eyebrow">إصدار مباشر</span><h2>إصدار شهادة يدوية</h2></div><span className="admin-panel-icon"><Award size={20}/></span></div>
   <form action={issueManual} className="admin-course-form">
    <label>الطالب<select name="student_id" required><option value="">اختر الطالب</option>{students?.map(s=><option key={s.id} value={s.id}>{s.full_name||s.id}</option>)}</select></label>
    <label>الدورة (اختياري)<select name="course_id"><option value="">— لا توجد —</option>{courses?.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></label><label>المبادرة (اختياري)<select name="initiative_id"><option value="">— لا توجد —</option>{initiatives?.map(i=><option key={i.id} value={i.id}>{i.title}</option>)}</select></label>
    <label className="wide">ملف الشهادة الجاهز (PDF)<input name="certificate_pdf" type="file" accept="application/pdf,.pdf" required/><small className="mt-1 block text-xs text-stone-500">سيُحفظ الملف كما رفعته تمامًا. وتُطبّق عليه جدولة الإصدار العام إن كانت مفعّلة.</small></label>
    <button type="submit">رفع الشهادة وإتاحتها للطالب</button>
   </form>
  </section>
  <section id="certificate-templates" className="admin-panel mt-4">
   <div className="admin-panel-heading"><div><span className="section-eyebrow">إعدادات الإصدار الآلي</span><h2>قوالب الشهادات</h2><p className="admin-panel-desc">أنشئ القالب، وارفع خلفيته، ثم اارفع خلفية الشهادة، واضبط موضع الاسم؛ ويُضاف اسم البرنامج ورقم الشهادة وتاريخ الإصدار تلقائيًا.</p></div><span className="admin-panel-icon"><Award size={20}/></span></div>
   <form action={createTemplate} className="admin-course-form">
    <label>اسم القالب<input name="title" required placeholder="اسم القالب"/></label>
    <label>الدورة المرتبطة (اختياري)<select name="course_id"><option value="">قالب عام للدورات</option>{courses?.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></label><label>المبادرة المرتبطة (اختياري)<select name="initiative_id"><option value="">— لا توجد —</option>{initiatives?.map(i=><option key={i.id} value={i.id}>{i.title}</option>)}</select></label>
    <label>طريقة الاستحقاق<select name="issue_mode" defaultValue="completion"><option value="completion">إتمام الدروس والاختبارات</option><option value="quiz_score">اجتياز الاختبارات بالدرجة المطلوبة</option><option value="lessons_only">إتمام جميع الدروس دون اختبار</option><option value="manual">إصدار يدوي فقط</option></select></label>
    <label>أدنى درجة للاختبار<input name="min_quiz_score" type="number" min="0" max="100" defaultValue="70"/></label><label>موعد إتاحة الشهادات للمستحقين<input name="available_at" type="datetime-local"/><small className="text-xs text-stone-500">تظهر في حساب الطالب بعد هذا الموعد، دون إرسال بريد إلكتروني.</small></label>
    <label className="admin-check"><input type="checkbox" name="active" defaultChecked/> قالب نشط</label>
    <button type="submit">إضافة قالب جديد</button>
   </form>
   {templates?.length?templates.map((t:any)=><div key={t.id} className="mt-5 border-t border-stone-100 pt-4">
    <div className="admin-course-row">
     <span className="admin-course-symbol"><Award size={18}/></span>
     <div className="admin-course-info"><b>{t.title}</b><small>{t.course_id?(courses?.find((course:any)=>course.id===t.course_id)?.title||"دورة محددة"):t.initiative_id?(initiatives?.find((initiative:any)=>initiative.id===t.initiative_id)?.title||"مبادرة محددة"):"قالب افتراضي للدورات"} · {t.issue_mode==="quiz_score"?"الاستحقاق بالاختبار":t.issue_mode==="lessons_only"?"إتمام الدروس":t.issue_mode==="manual"?"يدوي فقط":"إتمام الدروس والاختبارات"} · أدنى درجة: {t.min_quiz_score}%{t.available_at?" · الإتاحة: "+new Date(t.available_at).toLocaleString("ar-QA",{timeZone:"Asia/Qatar"}):""}</small></div>
     <span className={t.active?"admin-status published":"admin-status draft"}>{t.active?"نشط":"متوقف"}</span>
     <div className="admin-row-actions"><form action={async()=>{"use server";await setTemplateActive(t.id,!t.active)}}><button className="admin-toggle-button">{t.active?"تعطيل":"تفعيل"}</button></form><form action={async()=>{"use server";await deleteTemplate(t.id)}}><button className="admin-toggle-button text-red-700">حذف القالب</button></form></div>
    </div>
    <CertificateTemplateEditor templateId={t.id} title={t.title} backgroundPath={t.background_path||null} layout={t.layout||null}/>
   </div>):<div className="admin-empty"><Award size={25}/><b>لم تُنشأ قوالب بعد</b><p>أنشئ قالبًا للبدء في إعداد شكل الشهادة الآلية.</p></div>}
  </section>
  <section id="certificate-archive" className="admin-panel mt-4">
   <div className="admin-panel-heading"><div><span className="section-eyebrow">الأرشيف</span><h2>سجل الشهادات</h2></div></div>
   <div className="mt-4"><h3 className="mb-2 text-sm font-bold text-[#315b41]">الشهادات اليدوية ({(certs||[]).filter((c:any)=>c.issue_type==="manual").length})</h3>{(certs||[]).filter((c:any)=>c.issue_type==="manual").map((c:any)=><article key={c.id} className="admin-course-row">
    <span className="admin-course-symbol"><Award size={18}/></span>
    <div className="admin-course-info"><b>{c.profiles?.full_name||"طالب"} — {c.courses?.title||c.initiatives?.title||"برنامج"}</b><small>{c.certificate_number} · {c.issue_type==="manual"?"يدوية":"آلية"} · {new Date(c.issued_at).toLocaleDateString("ar")}</small></div>
    <span className={c.revoked_at?"admin-status cancelled":"admin-status published"}>{c.revoked_at?"ملغاة":"سارية"}</span>
    <div className="admin-row-actions"><Link href={`/certificates/${c.id}`}>عرض</Link>{!c.revoked_at&&<form action={async()=>{"use server";await revokeCertificate(c.id)}}><button>إلغاء</button></form>}</div>
   </article>)}</div>
   <div className="mt-6"><h3 className="mb-2 text-sm font-bold text-[#315b41]">الشهادات الآلية ({(certs||[]).filter((c:any)=>c.issue_type!=="manual").length})</h3>{(certs||[]).filter((c:any)=>c.issue_type!=="manual").map((c:any)=><article key={c.id} className="admin-course-row">
    <span className="admin-course-symbol"><Award size={18}/></span>
    <div className="admin-course-info"><b>{c.profiles?.full_name||"طالب"} — {c.courses?.title||"دورة"}</b><small>{c.certificate_number} · {c.issue_type==="manual"?"يدوية":"آلية"} · {new Date(c.issued_at).toLocaleDateString("ar")}</small></div>
    <span className={c.revoked_at?"admin-status cancelled":"admin-status published"}>{c.revoked_at?"ملغاة":"سارية"}</span>
    <div className="admin-row-actions"><Link href={`/certificates/${c.id}`}>عرض</Link>{!c.revoked_at&&<form action={async()=>{"use server";await revokeCertificate(c.id)}}><button>إلغاء</button></form>}</div>
   </article>)}</div>
  </section>
 </AdminFrame>;
}
