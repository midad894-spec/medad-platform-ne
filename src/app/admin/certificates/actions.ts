"use server";
import {revalidatePath} from "next/cache";import {requireStaffPermission} from "@/lib/admin-access";
async function admin(){return requireStaffPermission("manage_certificates");}
export async function issueManual(form:FormData){const {db,user}=await admin();const student_id=String(form.get("student_id")||"");const course_id=String(form.get("course_id")||"");if(!student_id||!course_id)throw new Error("اختر الطالب والدورة");const {error}=await db.from("certificates").insert({user_id:student_id,student_id,course_id,issue_type:"manual",issued_by:user.id,metadata:{source:"admin_manual_issue"}});if(error)throw new Error("تعذّر إصدار الشهادة: "+error.message);revalidatePath("/admin/certificates");revalidatePath("/dashboard");}
export async function revokeCertificate(id:string){const {db}=await admin();const {error}=await db.from("certificates").update({revoked_at:new Date().toISOString()}).eq("id",id);if(error)throw new Error(error.message);revalidatePath("/admin/certificates");}
export async function createTemplate(form:FormData){const {db}=await admin();const title=String(form.get("title")||"").trim();const course_id=String(form.get("course_id")||"")||null;const issue_mode=String(form.get("issue_mode")||"completion");const min_quiz_score=Number(form.get("min_quiz_score")??70);if(!title)throw new Error("اسم القالب مطلوب");if(!["completion","quiz_score","lessons_only","manual"].includes(issue_mode))throw new Error("طريقة الاستحقاق غير صالحة");if(!Number.isInteger(min_quiz_score)||min_quiz_score<0||min_quiz_score>100)throw new Error("درجة الاختبار يجب أن تكون بين 0 و100");const {error}=await db.from("certificate_templates").insert({title,course_id,issue_mode,completion_required:issue_mode==="completion"||issue_mode==="lessons_only",min_quiz_score,active:form.get("active")==="on"});if(error)throw new Error(error.message);revalidatePath("/admin/certificates");}
export async function setTemplateActive(id:string,active:boolean){const {db}=await admin();const {error}=await db.from("certificate_templates").update({active}).eq("id",id);if(error)throw new Error(error.message);revalidatePath("/admin/certificates");}
export async function saveTemplateDesign(templateId:string,layout:unknown,backgroundPath:string|null){
 const {db}=await admin();
 if(!templateId)throw new Error("القالب غير محدد");
 const raw=layout as {version?:unknown;fields?:unknown};
 if(!raw||!Array.isArray(raw.fields)||raw.fields.length>20)throw new Error("بيانات التصميم غير صالحة");
 const allowed=new Set(["brand","heading","intro","student","courseIntro","course","date","serial","qr","signature"]);
 const fields=raw.fields.map((item:any)=>{
  if(!item||!allowed.has(String(item.key)))throw new Error("يوجد عنصر غير معروف في التصميم");
  const x=Number(item.x),y=Number(item.y),fontSize=Number(item.fontSize);
  if(!Number.isFinite(x)||x<0||x>100||!Number.isFinite(y)||y<0||y>100||!Number.isFinite(fontSize)||fontSize<8||fontSize>48)throw new Error("موضع العنصر أو حجم الخط غير صالح");
  const color=String(item.color||"#174832");
  if(!/^#[0-9a-fA-F]{6}$/.test(color))throw new Error("لون غير صالح");
  const align=["right","center","left"].includes(String(item.align))?String(item.align):"center";
  return {key:String(item.key),label:String(item.label||item.key).slice(0,80),x,y,fontSize,color,align,bold:item.bold===true};
 });
 if(backgroundPath&&!/^templates[/][a-zA-Z0-9_-]+[/][a-zA-Z0-9_.-]+$/.test(backgroundPath))throw new Error("مسار خلفية القالب غير صالح");
 const {error}=await db.from("certificate_templates").update({layout:{version:1,fields},background_path:backgroundPath}).eq("id",templateId);
 if(error)throw new Error("تعذّر حفظ تصميم القالب: "+error.message);
 revalidatePath("/admin/certificates");
 revalidatePath("/certificates");
}
