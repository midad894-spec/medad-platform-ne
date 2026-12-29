"use server";
import {revalidatePath} from "next/cache";
import {requireStaffPermission} from "@/lib/admin-access";
async function admin(){return requireStaffPermission("manage_certificates");}

export async function issueManual(form:FormData){
 const {db,user}=await admin();
 const student_id=String(form.get("student_id")||"");
 const course_id=String(form.get("course_id")||"");const initiative_id=String(form.get("initiative_id")||"");
 const file=form.get("certificate_pdf");
 if(!student_id||(!course_id&&!initiative_id)||(course_id&&initiative_id))throw new Error("اختر الطالب ودورة واحدة أو مبادرة واحدة.");
 if(!(file instanceof File)||file.size===0)throw new Error("ارفع ملف الشهادة بصيغة PDF");
 if(file.type!=="application/pdf"||file.size>20*1024*1024)throw new Error("يجب أن يكون الملف PDF وألا يتجاوز 20 ميجابايت");
 const {data:release}=await db.from("certificate_release_settings").select("release_at").eq("id",true).maybeSingle();
 const available_at=release?.release_at||null;
 const path=`${student_id}/${crypto.randomUUID()}.pdf`;
 const bytes=new Uint8Array(await file.arrayBuffer());
 const {error:uploadError}=await db.storage.from("manual-certificates").upload(path,bytes,{contentType:"application/pdf",upsert:false});
 if(uploadError)throw new Error("تعذّر رفع ملف الشهادة: "+uploadError.message);
 const {error}=await db.from("certificates").insert({user_id:student_id,student_id,course_id:course_id||null,initiative_id:initiative_id||null,issue_type:"manual",issued_by:user.id,pdf_path:path,available_at,metadata:{source:"admin_manual_pdf_upload",original_filename:file.name}});
 if(error){await db.storage.from("manual-certificates").remove([path]);throw new Error("تعذّر إصدار الشهادة: "+error.message);}
 revalidatePath("/admin/certificates");revalidatePath("/dashboard");
}

export async function saveGlobalCertificateSchedule(form:FormData){
 const {db}=await admin();
 const raw=String(form.get("release_at")||"").trim();
 const release_at=raw?new Date(raw+"+03:00").toISOString():null;
 if(raw&&Number.isNaN(new Date(release_at as string).getTime()))throw new Error("موعد الإصدار العام غير صالح.");
 const {error}=await db.from("certificate_release_settings").upsert({id:true,release_at,updated_at:new Date().toISOString()},{onConflict:"id"});
 if(error)throw new Error("تعذّر حفظ موعد الإصدار العام: "+error.message);
 const {error:certificateError}=await db.from("certificates").update({available_at:release_at}).is("revoked_at",null);
 if(certificateError)throw new Error("حُفظ الموعد العام لكن تعذّر تحديث الشهادات الموجودة: "+certificateError.message);
 const {error:templateError}=await db.from("certificate_templates").update({available_at:release_at}).not("id","is",null);
 if(templateError)throw new Error("حُفظ الموعد العام لكن تعذّر تحديث مواعيد القوالب: "+templateError.message);
 revalidatePath("/admin/certificates");revalidatePath("/dashboard");
}

export async function revokeCertificate(id:string){
 const {db}=await admin();
 const {error}=await db.from("certificates").update({revoked_at:new Date().toISOString()}).eq("id",id);
 if(error)throw new Error(error.message);
 revalidatePath("/admin/certificates");revalidatePath("/dashboard");
}

export async function createTemplate(form:FormData){
 const {db}=await admin();
 const title=String(form.get("title")||"").trim();
 const course_id=String(form.get("course_id")||"")||null;const initiative_id=String(form.get("initiative_id")||"")||null;const availableRaw=String(form.get("available_at")||"").trim();const available_at=availableRaw?new Date(availableRaw+"+03:00").toISOString():null;
 const issue_mode=String(form.get("issue_mode")||"completion");
 const min_quiz_score=Number(form.get("min_quiz_score")??70);
 if(!title)throw new Error("اسم القالب مطلوب");if(course_id&&initiative_id)throw new Error("اختر دورة أو مبادرة واحدة، لا كليهما.");if(availableRaw&&(!available_at||Number.isNaN(new Date(available_at).getTime())))throw new Error("موعد إتاحة الشهادات غير صالح.");
 if(!["completion","quiz_score","lessons_only","manual"].includes(issue_mode))throw new Error("طريقة الاستحقاق غير صالحة");
 if(!Number.isInteger(min_quiz_score)||min_quiz_score<0||min_quiz_score>100)throw new Error("درجة الاختبار يجب أن تكون بين 0 و100");
 const layout={version:2,name:{x:50,y:50,fontFamily:"Arial",fontSize:30,color:"#173f2d",align:"center",bold:true}};
 const {error}=await db.from("certificate_templates").insert({title,course_id,initiative_id,available_at,issue_mode,completion_required:issue_mode==="completion"||issue_mode==="lessons_only",min_quiz_score,active:form.get("active")==="on",layout});
 if(error)throw new Error(error.message);
 revalidatePath("/admin/certificates");
}

export async function setTemplateActive(id:string,active:boolean){
 const {db}=await admin();const {error}=await db.from("certificate_templates").update({active}).eq("id",id);
 if(error)throw new Error(error.message);revalidatePath("/admin/certificates");
}

export async function deleteTemplate(id:string){
 const {db}=await admin();
 const {data:template,error:readError}=await db.from("certificate_templates").select("id,title,background_path,layout").eq("id",id).maybeSingle();
 if(readError||!template)throw new Error("تعذّر العثور على القالب");
 const {data:issued,error:issuedError}=await db.from("certificates").select("id,metadata").eq("template_id",id);
 if(issuedError)throw new Error("تعذّر حفظ بيانات الشهادات السابقة");
 for(const cert of issued||[]){
  const metadata={...((cert.metadata as Record<string,unknown>)||{}),template_snapshot:{title:template.title,background_path:template.background_path,layout:template.layout}};
  const {error}=await db.from("certificates").update({metadata,template_id:null}).eq("id",cert.id);
  if(error)throw new Error("تعذّر حفظ نسخة القالب لشهادة سابقة: "+error.message);
 }
 const {error}=await db.from("certificate_templates").delete().eq("id",id);
 if(error)throw new Error("تعذّر حذف القالب: "+error.message);
 revalidatePath("/admin/certificates");revalidatePath("/certificates");revalidatePath("/dashboard");
}

export async function saveTemplateDesign(templateId:string,layout:unknown,backgroundPath:string|null){
 const {db}=await admin();
 if(!templateId)throw new Error("القالب غير محدد");
 const raw=layout as {name?:unknown};
 const name=raw?.name as Record<string,unknown>|undefined;
 if(!name)throw new Error("إعدادات الاسم غير صالحة");
 const x=Number(name.x),y=Number(name.y),fontSize=Number(name.fontSize);
 const color=String(name.color||"#173f2d"),fontFamily=String(name.fontFamily||"Arial");
 const align=String(name.align||"center");
 if(!Number.isFinite(x)||x<0||x>100||!Number.isFinite(y)||y<0||y>100||!Number.isFinite(fontSize)||fontSize<10||fontSize>72)throw new Error("موضع الاسم أو حجم الخط غير صالح");
 if(!/^#[0-9a-fA-F]{6}$/.test(color))throw new Error("لون الاسم غير صالح");
 if(!["Arial","Tahoma","Amiri","Noto Naskh Arabic","Traditional Arabic","Cairo"].includes(fontFamily))throw new Error("نوع الخط غير صالح");
 if(!["right","center","left"].includes(align))throw new Error("محاذاة الاسم غير صالحة");
 if(backgroundPath&&!/^templates[/][a-zA-Z0-9_-]+[/][a-zA-Z0-9_.-]+$/.test(backgroundPath))throw new Error("مسار خلفية القالب غير صالح");
 const normalized={version:2,name:{x,y,fontSize,color,fontFamily,align,bold:name.bold===true}};
 const {error}=await db.from("certificate_templates").update({layout:normalized,background_path:backgroundPath}).eq("id",templateId);
 if(error)throw new Error("تعذّر حفظ القالب: "+error.message);
 revalidatePath("/admin/certificates");revalidatePath("/certificates");revalidatePath("/dashboard");
}
