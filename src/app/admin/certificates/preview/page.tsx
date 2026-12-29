import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {requireStaffPermission} from "@/lib/admin-access";
import AdminFrame from "@/components/admin-frame";

type Search = {course_id?:string|string[]};
export default async function CertificatePreview({searchParams}:{searchParams:Promise<Search>}){
 await requireStaffPermission("manage_certificates");
 const params=await searchParams;
 const ids=(Array.isArray(params.course_id)?params.course_id:params.course_id?[params.course_id]:[]).filter((id)=>/^[0-9a-f-]{36}$/i.test(id)).slice(0,20);
 if(!ids.length)redirect("/admin/certificates#certificate-preview");
 const db=await createClient();
 const [{data:courses},{data:templates}]=await Promise.all([
  db.from("courses").select("id,title").in("id",ids),
  db.from("certificate_templates").select("id,title,course_id,initiative_id,background_path,layout,active").eq("active",true).is("initiative_id",null).order("created_at",{ascending:false})
 ]);
 const rows=(courses||[]).map((course:any)=>{
  const template=(templates||[]).find((t:any)=>t.course_id===course.id)||(templates||[]).find((t:any)=>!t.course_id);
  return {course,template};
 });
 return <AdminFrame title="معاينة الشهادات" description="مراجعة شكل الشهادات قبل إصدارها. هذه المعاينة تجريبية ولا تنشئ سجلات شهادات.">
  <div className="admin-panel mb-4"><Link href="/admin/certificates#certificate-preview" className="admin-toggle-button">العودة إلى إدارة الشهادات</Link><p className="mt-3 text-sm text-stone-600">تظهر هنا القوالب النشطة المرتبطة بكل دورة، أو القالب العام عند عدم وجود قالب خاص. الاسم ورقم الشهادة والتاريخ بيانات تجريبية.</p></div>
  <div className="space-y-5">
   {rows.map(({course,template}:any)=><section key={course.id} className="admin-panel">
    <h2 className="mb-3 text-lg font-extrabold text-[#174832]">{course.title}</h2>
    {!template?<p className="text-sm text-stone-500">لا يوجد قالب آلي نشط لهذه الدورة أو قالب عام؛ لا توجد معاينة متاحة.</p>:<><p className="mb-3 text-xs text-stone-500">القالب: {template.title}</p><div className="relative mx-auto aspect-[1.414/1] w-full max-w-5xl overflow-hidden rounded-xl border border-[#d8cfb9] bg-white shadow-sm">
     {template.background_path&&<img src={db.storage.from("certificate-templates").getPublicUrl(template.background_path).data.publicUrl} alt="" className="absolute inset-0 h-full w-full object-fill"/>}
     {(()=>{const raw=(template.layout as any)||{};const name=raw.name||{};const style=(field:any,fallback:any)=>({left:(field.x??fallback.x)+"%",top:(field.y??fallback.y)+"%",fontSize:"clamp(9px,"+(field.fontSize??fallback.fontSize)+"px,40px)",fontFamily:field.fontFamily||"Arial",color:field.color||"#173f2d",textAlign:field.align||"center",fontWeight:field.bold?700:400} as React.CSSProperties);const fields=raw.fields||{};const courseField=fields.course||{x:50,y:68,fontSize:21};const dateField=fields.date||{x:50,y:85,fontSize:13};const numberField=fields.number||{x:50,y:91,fontSize:11};return <><div className="absolute z-10 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap px-2" style={style(name,{x:50,y:52,fontSize:30})}>اسم الطالب (معاينة)</div><div className="absolute z-10 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap px-2" style={style(courseField,{x:50,y:68,fontSize:21})}>{course.title}</div><div className="absolute z-10 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap px-2" style={style(dateField,{x:50,y:85,fontSize:13})}>تاريخ الإصدار</div><div className="absolute z-10 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap px-2" style={style(numberField,{x:50,y:91,fontSize:11})}>رقم الشهادة: PREVIEW</div></>;})()}
     {!template.background_path&&<div className="absolute inset-0 grid place-items-center text-sm text-stone-500">لم تُرفع خلفية لهذا القالب بعد.</div>}
    </div></>}
   </section>)}
  </div>
 </AdminFrame>;
}
