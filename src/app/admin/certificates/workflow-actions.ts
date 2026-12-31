"use server";
import {revalidatePath} from "next/cache";
import {requireStaffPermission} from "@/lib/admin-access";
async function admin(){return requireStaffPermission("manage_certificates");}
async function allRows(query:any){const rows:any[]=[];let start=0;while(true){const {data,error}=await query.range(start,start+999);if(error)throw new Error(error.message);rows.push(...(data||[]));if(!data||data.length<1000)break;start+=1000;}return rows;}
function dayCount(start:string|null,end:string|null){if(!start||!end)return 0;return Math.max(0,Math.floor((new Date(end+"T12:00:00Z").getTime()-new Date(start+"T12:00:00Z").getTime())/86400000)+1);}
export async function prepareCertificateBatch(form:FormData){
 const {db,user}=await admin();const templateId=String(form.get("template_id")||""),scheduledRaw=String(form.get("scheduled_at")||"").trim();
 if(!templateId)throw new Error("اختر قالب الشهادة أولًا.");
 const scheduledAt=scheduledRaw?new Date(scheduledRaw+"+03:00").toISOString():new Date().toISOString();if(Number.isNaN(new Date(scheduledAt).getTime()))throw new Error("موعد الإطلاق غير صالح.");
 const {data:template,error:templateError}=await db.from("certificate_templates").select("id,title,course_id,initiative_id,active,eligibility_mode,completion_percent,issue_mode,min_quiz_score").eq("id",templateId).maybeSingle();
 if(templateError||!template||!template.active)throw new Error("القالب غير موجود أو غير نشط.");if(Boolean(template.course_id)===Boolean(template.initiative_id))throw new Error("اربط القالب بدورة واحدة أو مبادرة واحدة قبل التجهيز.");
 let candidates:{student_id:string;completion_percent:number;quizOk?:boolean}[]=[];
 if(template.course_id){
  const enrollments=await allRows(db.from("enrollments").select("user_id,student_id,status").eq("course_id",template.course_id).in("status",["active","completed"]));
  const allStudentIds=[...new Set(enrollments.map((e:any)=>e.user_id||e.student_id).filter(Boolean))] as string[];
  const existingCertificates=allStudentIds.length?await allRows(db.from("certificates").select("student_id").eq("course_id",template.course_id).eq("issue_type","automatic")):[];
  const existingIds=new Set(existingCertificates.map((c:any)=>c.student_id));
  const studentIds=allStudentIds.filter(id=>!existingIds.has(id));
  const lessons=await allRows(db.from("lessons").select("id").eq("course_id",template.course_id)),lessonIds=lessons.map((x:any)=>x.id);
  const progress=studentIds.length&&lessonIds.length?await allRows(db.from("lesson_progress").select("student_id,lesson_id").in("student_id",studentIds).in("lesson_id",lessonIds)):[];
  candidates=studentIds.map(studentId=>{const done=new Set(progress.filter((p:any)=>p.student_id===studentId).map((p:any)=>p.lesson_id)).size;return {student_id:studentId,completion_percent:lessonIds.length?Math.round(done/lessonIds.length*100):0};})
   .filter(x=>template.eligibility_mode==="admin_approval"||(template.eligibility_mode==="completion_percent"?x.completion_percent>=Number(template.completion_percent||100):x.completion_percent===100));
 }else{
  const initiative=await db.from("initiatives").select("start_date,end_date").eq("id",template.initiative_id).maybeSingle();
  const participants=await allRows(db.from("initiative_participations").select("id,user_id,status,progress").eq("initiative_id",template.initiative_id).in("status",["active","completed"]));
  const existingCertificates=await allRows(db.from("certificates").select("student_id").eq("initiative_id",template.initiative_id).eq("issue_type","automatic"));
  const existingIds=new Set(existingCertificates.map((c:any)=>c.student_id));
  const eligibleParticipants=participants.filter((p:any)=>!existingIds.has(p.user_id));
  const participationIds=eligibleParticipants.map((p:any)=>p.id),logs=participationIds.length?await allRows(db.from("initiative_daily_logs").select("participation_id,log_date,completed").eq("initiative_id",template.initiative_id).in("participation_id",participationIds)):[];
  const totalDays=dayCount(initiative.data?.start_date||null,initiative.data?.end_date||null);
  candidates=eligibleParticipants.map((p:any)=>{const completedDays=new Set(logs.filter((x:any)=>x.participation_id===p.id&&x.completed).map((x:any)=>x.log_date)).size;const percent=totalDays?Math.min(100,Math.round(completedDays/totalDays*100)):Math.max(0,Math.min(100,Number(p.progress)||0));return {student_id:p.user_id,completion_percent:percent};})
   .filter(x=>template.eligibility_mode==="admin_approval"||(template.eligibility_mode==="completion_percent"?x.completion_percent>=Number(template.completion_percent||100):x.completion_percent===100));
 }
 if(!candidates.length)throw new Error("لا يوجد طلاب مستحقون وفق الشرط المحدد.");
 const {data:batch,error:batchError}=await db.from("certificate_preparation_batches").insert({template_id:template.id,course_id:template.course_id,initiative_id:template.initiative_id,scheduled_at:scheduledAt,status:"review",created_by:user.id}).select("id").single();
 if(batchError||!batch)throw new Error("تعذّر إنشاء دفعة الشهادات: "+(batchError?.message||""));
 const {error:itemError}=await db.from("certificate_preparation_items").insert(candidates.map(x=>({batch_id:batch.id,student_id:x.student_id,completion_percent:x.completion_percent,status:"awaiting_review"})));
 if(itemError){await db.from("certificate_preparation_batches").delete().eq("id",batch.id);throw new Error("تعذّر تجهيز قائمة الشهادات: "+itemError.message);}
 revalidatePath("/admin/certificates");revalidatePath("/dashboard");
}
export async function reviewPreparedCertificate(itemId:string,approved:boolean){
 const {db,user}=await admin();const {data:item,error:readError}=await db.from("certificate_preparation_items").select("id,batch_id,status").eq("id",itemId).maybeSingle();
 if(readError||!item||item.status==="released")throw new Error("الشهادة غير متاحة للمراجعة.");
 const {error}=await db.from("certificate_preparation_items").update({status:approved?"approved":"rejected",reviewed_by:user.id,reviewed_at:new Date().toISOString()}).eq("id",itemId);if(error)throw new Error("تعذّر حفظ قرار المراجعة: "+error.message);
 const {data:items}=await db.from("certificate_preparation_items").select("status").eq("batch_id",item.batch_id);
 if((items||[]).every((x:any)=>x.status!=="awaiting_review")){
  const hasApproved=(items||[]).some((x:any)=>x.status==="approved"||x.status==="released");
  await db.from("certificate_preparation_batches").update({status:hasApproved?"ready":"cancelled"}).eq("id",item.batch_id);
  if(hasApproved){const {error:releaseError}=await db.rpc("release_due_certificate_batches");if(releaseError)throw new Error("تم اعتماد الشهادات لكن تعذّر تنفيذ الإطلاق: "+releaseError.message);}
 }
 revalidatePath("/admin/certificates");revalidatePath("/dashboard");
}
export async function savePersonalCertificateLayout(form:FormData){
 const {db}=await admin();const itemId=String(form.get("item_id")||""),x=Number(form.get("x")),y=Number(form.get("y")),fontSize=Number(form.get("font_size"));
 const color=String(form.get("color")||"#173f2d"),fontFamily=String(form.get("font_family")||"Noto Sans Arabic"),align=String(form.get("align")||"center");
 if(!itemId||![x,y,fontSize].every(Number.isFinite)||x<0||x>100||y<0||y>100||fontSize<10||fontSize>96)throw new Error("راجع موضع الاسم وحجمه.");
 if(!/^#[0-9a-fA-F]{6}$/.test(color)||!["right","center","left"].includes(align))throw new Error("إعدادات الاسم غير صالحة.");
 const allowed=["Noto Sans Arabic","IBM Plex Sans Arabic","Tajawal","Cairo","Amiri","Aref Ruqaa","Noto Naskh Arabic","Changa","El Messiri","Almarai","Tahoma","Arial"];if(!allowed.includes(fontFamily))throw new Error("الخط المختار غير مدعوم.");
 const {data:item,error:readError}=await db.from("certificate_preparation_items").select("id,status,personal_layout").eq("id",itemId).maybeSingle();if(readError||!item||item.status==="released")throw new Error("لا يمكن تعديل شهادة أُطلقت بالفعل.");
 const personal_layout={...((item.personal_layout as any)||{}),name:{x,y,fontSize,color,fontFamily,align,bold:true}};
 const {error}=await db.from("certificate_preparation_items").update({personal_layout}).eq("id",itemId);if(error)throw new Error("تعذّر حفظ التعديل الفردي: "+error.message);revalidatePath("/admin/certificates");
}
export async function releasePreparedBatchNow(batchId:string){
 const {db}=await admin();const {data:batch,error}=await db.from("certificate_preparation_batches").select("id,status").eq("id",batchId).maybeSingle();
 if(error||!batch||batch.status!=="ready")throw new Error("لا يمكن إطلاق الدفعة قبل مراجعة كل شهادة واعتماد المستحقين.");
 const {error:updateError}=await db.from("certificate_preparation_batches").update({scheduled_at:new Date().toISOString()}).eq("id",batchId);if(updateError)throw new Error(updateError.message);
 const {error:releaseError}=await db.rpc("release_due_certificate_batches");if(releaseError)throw new Error("تعذّر إطلاق الشهادات: "+releaseError.message);revalidatePath("/admin/certificates");revalidatePath("/dashboard");
}
