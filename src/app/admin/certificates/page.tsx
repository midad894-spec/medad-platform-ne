import Link from "next/link";
import {requireStaffPermission} from "@/lib/admin-access";
import {issueManual,revokeCertificate,createTemplate,setTemplateActive,deleteTemplate} from "./actions";
import {prepareCertificateBatch,reviewPreparedCertificate,savePersonalCertificateLayout,releasePreparedBatchNow} from "./workflow-actions";
import CertificateTemplateEditor from "./template-editor";
import {Award} from "lucide-react";
import AdminFrame from "@/components/admin-frame";

async function CertificateBatchItems({batchId}:{batchId:string}){
 const {db}=await requireStaffPermission("manage_certificates");
 const {data:batch}=await db.from("certificate_preparation_batches").select("template_id").eq("id",batchId).maybeSingle();
 const {data:template}=batch?.template_id?await db.from("certificate_templates").select("background_path,layout").eq("id",batch.template_id).maybeSingle():{data:null};
 const backgroundUrl=template?.background_path?db.storage.from("certificate-templates").getPublicUrl(template.background_path).data.publicUrl:"";
 const {data:items}=await db.from("certificate_preparation_items").select("id,student_id,completion_percent,status,personal_layout,certificate_id").eq("batch_id",batchId).order("created_at",{ascending:true});
 const ids=(items||[]).map((x:any)=>x.student_id),{data:profiles}=ids.length?await db.from("profiles").select("id,full_name").in("id",ids):{data:[] as any[]};
 const names=new Map((profiles||[]).map((x:any)=>[x.id,x.full_name]));
 return <div className="mt-4 space-y-3">{items?.map((item:any)=><article key={item.id} className="rounded-xl border border-[#eee9dd] bg-[#fbfaf6] p-3">
  <div className="flex flex-wrap items-center justify-between gap-2"><div><b className="text-xs text-[#31563d]">{names.get(item.student_id)||"طالب"}</b><p className="mt-1 text-[10px] text-stone-500">نسبة الإنجاز: {item.completion_percent}%</p></div><span className={item.status==="released"?"admin-status published":item.status==="rejected"?"admin-status cancelled":"admin-status draft"}>{item.status==="released"?"أُطلقت":item.status==="approved"?"معتمدة":item.status==="rejected"?"مستبعدة":"بانتظار المراجعة"}</span></div>
  <div className="relative mx-auto mt-3 aspect-[1.414/1] w-full max-w-xl overflow-hidden rounded-lg border border-[#d8cfb9] bg-white" style={backgroundUrl?{backgroundImage:`url(${backgroundUrl})`,backgroundSize:"100% 100%"}:{}}><div className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap px-2" style={{left:(item.personal_layout?.name?.x??template?.layout?.name?.x??50)+"%",top:(item.personal_layout?.name?.y??template?.layout?.name?.y??52)+"%",fontFamily:item.personal_layout?.name?.fontFamily??template?.layout?.name?.fontFamily??"Noto Sans Arabic",fontSize:`clamp(10px,${item.personal_layout?.name?.fontSize??template?.layout?.name?.fontSize??30}px,72px)`,color:item.personal_layout?.name?.color??template?.layout?.name?.color??"#173f2d",fontWeight:700}}>{names.get(item.student_id)||"اسم الطالب"}</div></div>
  {item.status!=="released"&&<><form action={savePersonalCertificateLayout} className="mt-3 grid gap-2 sm:grid-cols-3"><input type="hidden" name="item_id" value={item.id}/>
   <label className="text-[10px] text-stone-600">الموضع الأفقي %<input name="x" type="number" min="0" max="100" defaultValue={item.personal_layout?.name?.x??50} className="mt-1 w-full rounded-lg border border-stone-200 bg-white p-2 text-xs"/></label>
   <label className="text-[10px] text-stone-600">الموضع الرأسي %<input name="y" type="number" min="0" max="100" defaultValue={item.personal_layout?.name?.y??52} className="mt-1 w-full rounded-lg border border-stone-200 bg-white p-2 text-xs"/></label>
   <label className="text-[10px] text-stone-600">حجم الاسم px<input name="font_size" type="number" min="10" max="96" defaultValue={item.personal_layout?.name?.fontSize??30} className="mt-1 w-full rounded-lg border border-stone-200 bg-white p-2 text-xs"/></label>
   <label className="text-[10px] text-stone-600">الخط<select name="font_family" defaultValue={item.personal_layout?.name?.fontFamily??"Noto Sans Arabic"} className="mt-1 w-full rounded-lg border border-stone-200 bg-white p-2 text-xs"><option>Noto Sans Arabic</option><option>IBM Plex Sans Arabic</option><option>Tajawal</option><option>Cairo</option><option>Amiri</option><option>Aref Ruqaa</option><option>Noto Naskh Arabic</option><option>Changa</option><option>El Messiri</option><option>Almarai</option></select></label>
   <label className="text-[10px] text-stone-600">محاذاة<select name="align" defaultValue={item.personal_layout?.name?.align??"center"} className="mt-1 w-full rounded-lg border border-stone-200 bg-white p-2 text-xs"><option value="right">يمين</option><option value="center">وسط</option><option value="left">يسار</option></select></label>
   <label className="text-[10px] text-stone-600">لون الاسم<input name="color" type="color" defaultValue={item.personal_layout?.name?.color??"#173f2d"} className="mt-1 h-9 w-full rounded-lg border border-stone-200 bg-white p-1"/></label>
   <button className="rounded-lg bg-[#315b41] px-3 py-2 text-xs font-bold text-white sm:col-span-3">حفظ التعديل الفردي للاسم</button></form>
   <div className="mt-3 flex flex-wrap gap-2"><form action={async()=>{"use server";await reviewPreparedCertificate(item.id,true)}}><button className="admin-toggle-button">اعتماد الشهادة</button></form><form action={async()=>{"use server";await reviewPreparedCertificate(item.id,false)}}><button className="admin-toggle-button text-red-700">استبعاد الشهادة</button></form></div></>}
  {item.certificate_id&&<Link className="mt-2 inline-block text-xs font-bold text-[#47734d] underline" href={"/certificates/"+item.certificate_id}>عرض الشهادة الصادرة</Link>}
 </article>)}</div>;
}

export default async function CertificatesAdmin(){
 const {db}=await requireStaffPermission("manage_certificates");
 const [{data:students},{data:courses},{data:initiatives},{data:certs},{data:templates},{data:batches}]=await Promise.all([
  db.from("profiles").select("id,full_name").eq("role","member").order("full_name"),
  db.from("courses").select("id,title").order("title"),
  db.from("initiatives").select("id,title").order("title"),
  db.from("certificates").select("id,student_id,certificate_number,issue_type,issued_at,revoked_at,profiles!certificates_student_id_fkey(full_name),courses(title),initiatives(title)").order("issued_at",{ascending:false}).limit(100),
  db.from("certificate_templates").select("id,title,active,min_quiz_score,background_path,layout,course_id,initiative_id,issue_mode,available_at,eligibility_mode,completion_percent").order("created_at",{ascending:false}),
  db.from("certificate_preparation_batches").select("id,template_id,course_id,initiative_id,scheduled_at,status,created_at,released_at").order("created_at",{ascending:false}).limit(50)
 ]);
 return <AdminFrame title="إدارة الشهادات" description="قوالب الشهادات وإصداراتها اليدوية والآلية وسجل التحقق.">
  <nav className="admin-panel flex flex-wrap gap-2" aria-label="أقسام الشهادات"><a className="admin-toggle-button" href="#manual-certificates">إصدار يدوي</a><a className="admin-toggle-button" href="#certificate-templates">القوالب والآلية</a><a className="admin-toggle-button" href="#certificate-preparation">تجهيز ومراجعة الشهادات</a><a className="admin-toggle-button" href="#certificate-archive">سجل الشهادات</a><Link className="admin-toggle-button" href="/dashboard">شهادات الطلاب</Link></nav>
  <section id="manual-certificates" className="admin-panel">
   <div className="admin-panel-heading"><div><span className="section-eyebrow">إصدار مباشر</span><h2>إصدار شهادة يدوية</h2></div><span className="admin-panel-icon"><Award size={20}/></span></div>
   <form action={issueManual} className="admin-course-form">
    <label>الطالب<select name="student_id" required><option value="">اختر الطالب</option>{students?.map(s=><option key={s.id} value={s.id}>{s.full_name||s.id}</option>)}</select></label>
    <label>الدورة (اختياري)<select name="course_id"><option value="">— لا توجد —</option>{courses?.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></label><label>المبادرة (اختياري)<select name="initiative_id"><option value="">— لا توجد —</option>{initiatives?.map(i=><option key={i.id} value={i.id}>{i.title}</option>)}</select></label>
    <label className="wide">ملف الشهادة الجاهز (PDF)<input name="certificate_pdf" type="file" accept="application/pdf,.pdf" required/><small className="mt-1 block text-xs text-stone-500">سيُرسل الملف كما رفعته تمامًا، دون تغيير أو إضافة أي عناصر.</small></label>
    <button type="submit">رفع الشهادة وإتاحتها للطالب</button>
   </form>
  </section>
  <section id="certificate-preparation" className="admin-panel mt-4">
   <div className="admin-panel-heading"><div><span className="section-eyebrow">مراجعة واعتماد قبل الإطلاق</span><h2>تجهيز دفعات الشهادات</h2><p className="admin-panel-desc">يُنشئ النظام شهادة مستقلة لكل طالب، ويجمعها حسب الدورة أو المبادرة، ثم يتيح معاينتها وتعديل اسم كل طالب واعتماد شهادته قبل موعد الإطلاق.</p></div><span className="admin-panel-icon"><Award size={20}/></span></div>
   <form action={prepareCertificateBatch} className="admin-course-form">
    <label>القالب المرتبط ببرنامج محدد<select name="template_id" required><option value="">اختر قالبًا</option>{templates?.filter((t:any)=>t.active&&(t.course_id||t.initiative_id)).map((t:any)=><option key={t.id} value={t.id}>{t.title} · {t.course_id?(courses?.find((c:any)=>c.id===t.course_id)?.title||"دورة"):(initiatives?.find((i:any)=>i.id===t.initiative_id)?.title||"مبادرة")}</option>)}</select></label>
    <label>موعد إطلاق الشهادات<input name="scheduled_at" type="datetime-local"/><small className="text-xs text-stone-500">اتركه فارغًا للإطلاق فور اعتماد الدفعة.</small></label><button type="submit">تجهيز شهادات الطلاب</button>
   </form>
   {batches?.length?batches.map((batch:any)=><article key={batch.id} className="mt-5 rounded-2xl border border-[#e7e2d6] bg-[#fffefa] p-4">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><b className="text-sm text-[#214632]">{templates?.find((t:any)=>t.id===batch.template_id)?.title||"قالب شهادة"}</b><p className="mt-1 text-xs text-stone-500">{batch.course_id?(courses?.find((c:any)=>c.id===batch.course_id)?.title||"دورة"):(initiatives?.find((i:any)=>i.id===batch.initiative_id)?.title||"مبادرة")} · موعد الإطلاق: {new Date(batch.scheduled_at).toLocaleString("ar-QA",{timeZone:"Asia/Qatar"})}</p></div><span className={batch.status==="released"?"admin-status published":batch.status==="ready"?"admin-status draft":"admin-status cancelled"}>{batch.status==="released"?"أُطلقت":batch.status==="ready"?"جاهزة للإطلاق":batch.status==="review"?"قيد المراجعة":"ملغاة"}</span></div>
    <CertificateBatchItems batchId={batch.id}/>
    {batch.status==="ready"&&<form action={async()=>{"use server";await releasePreparedBatchNow(batch.id)}} className="mt-3"><button className="admin-toggle-button">إطلاق هذه الدفعة الآن</button></form>}
   </article>):<div className="admin-empty"><Award size={25}/><b>لا توجد دفعات مجهزة بعد</b><p>اختر قالبًا مرتبطًا بدورة أو مبادرة واضغط تجهيز.</p></div>}
  </section>
  <section id="certificate-templates" className="admin-panel mt-4">
   <div className="admin-panel-heading"><div><span className="section-eyebrow">إعدادات الإصدار الآلي</span><h2>قوالب الشهادات</h2><p className="admin-panel-desc">أنشئ القالب، وارفع خلفيته، ثم اارفع خلفية الشهادة، واضبط موضع الاسم؛ ويُضاف اسم البرنامج ورقم الشهادة وتاريخ الإصدار تلقائيًا.</p></div><span className="admin-panel-icon"><Award size={20}/></span></div>
   <form action={createTemplate} className="admin-course-form">
    <label>اسم القالب<input name="title" required placeholder="اسم القالب"/></label>
    <label>الدورة المرتبطة (اختياري)<select name="course_id"><option value="">قالب عام للدورات</option>{courses?.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></label><label>المبادرة المرتبطة (اختياري)<select name="initiative_id"><option value="">— لا توجد —</option>{initiatives?.map(i=><option key={i.id} value={i.id}>{i.title}</option>)}</select></label>
    
    <label>شرط منح الشهادة<select name="eligibility_mode" defaultValue="completion"><option value="completion">إتمام جميع أيام / متطلبات البرنامج</option><option value="completion_percent">بلوغ نسبة إتمام تحددها الإدارة</option><option value="admin_approval">تجهيز قائمة المشاركين للموافقة الإدارية</option></select></label><label>نسبة الإتمام المطلوبة %<input name="completion_percent" type="number" min="1" max="100" defaultValue="80"/><small className="text-xs text-stone-500">تُستخدم عند اختيار شرط النسبة.</small></label>
    <label className="admin-check"><input type="checkbox" name="active" defaultChecked/> قالب نشط</label>
    <button type="submit">إضافة قالب جديد</button>
   </form>
   {templates?.length?templates.map((t:any)=><div key={t.id} className="mt-5 border-t border-stone-100 pt-4">
    <div className="admin-course-row">
     <span className="admin-course-symbol"><Award size={18}/></span>
     <div className="admin-course-info"><b>{t.title}</b><small>{t.course_id?(courses?.find((course:any)=>course.id===t.course_id)?.title||"دورة محددة"):(initiatives?.find((initiative:any)=>initiative.id===t.initiative_id)?.title||"مبادرة محددة")} · {t.eligibility_mode==="admin_approval"?"اعتماد إداري":t.eligibility_mode==="completion_percent"?"نسبة إتمام "+t.completion_percent+"%":"إتمام كامل"} · {t.active?"نشط":"متوقف"}</small></div>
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
