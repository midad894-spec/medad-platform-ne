"use server";
import {revalidatePath} from "next/cache";
import {requireStaffPermission} from "@/lib/admin-access";
async function context(){const {db}=await requireStaffPermission("manage_initiatives");const {data:{user}}=await db.auth.getUser();if(!user)throw new Error("يجب تسجيل الدخول");return {db,user};}
function dateTime(value:FormDataEntryValue|null){const v=String(value||"").trim();return v?new Date(v+"+03:00").toISOString():null;}
async function syncCalendar(db:any,userId:string,id:string,title:string,description:string,start:string|null,end:string|null,visible:boolean,registrationCloseDate:string|null){
 for(const [type,date,label] of [["start",start,"بداية"],["end",end,"ختام"]] as const){
  if(!date){await db.from("events").delete().eq("initiative_id",id).eq("initiative_event_type",type);continue;}
  const startsAt=new Date(date+"T09:00:00+03:00").toISOString();
  const {error}=await db.from("events").upsert({initiative_id:id,initiative_event_type:type,title:(label==="بداية"?"انطلاق مبادرة: ":"ختام مبادرة: ")+title,description:description||"موعد مرتبط بمبادرة من مبادرات مِداد.",starts_at:startsAt,ends_at:null,visibility:visible?"public":"private",created_by:userId},{onConflict:"initiative_id,initiative_event_type"});
  if(error)throw new Error("تعذر ربط موعد المبادرة بالتقويم: "+error.message);
 }
 const {error:removeRegistration}=await db.from("events").delete().eq("initiative_id",id).is("initiative_event_type",null).like("title","إغلاق التسجيل: %");
 if(removeRegistration)throw new Error("تعذّر تحديث موعد إغلاق التسجيل في التقويم.");
 if(visible&&registrationCloseDate){
  const {error:closeError}=await db.from("events").insert({initiative_id:id,initiative_event_type:null,title:"إغلاق التسجيل: "+title,description:"آخر موعد للتسجيل في هذه المبادرة.",starts_at:registrationCloseDate,ends_at:null,visibility:"public",created_by:userId});
  if(closeError)throw new Error("تعذّر إضافة موعد إغلاق التسجيل إلى التقويم: "+closeError.message);
 }
}
async function saveCover(db:any,id:string,form:FormData){const file=form.get("cover_file");if(!(file instanceof File)||!file.size)return null;if(file.size>5*1024*1024)throw new Error("حجم غلاف المبادرة يجب ألا يتجاوز 5 ميجابايت.");const allowed:Record<string,string>={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/avif":"avif"};const ext=allowed[file.type];if(!ext)throw new Error("صيغة صورة الغلاف غير مدعومة.");const path="initiatives/"+id+"/"+crypto.randomUUID()+"."+ext;const {error}=await db.storage.from("homepage-course-covers").upload(path,file,{contentType:file.type,upsert:false});if(error)throw new Error("تعذّر رفع غلاف المبادرة: "+error.message);return db.storage.from("homepage-course-covers").getPublicUrl(path).data.publicUrl;}
function payload(form:FormData){return {title:String(form.get("title")||"").trim(),description:String(form.get("description")||"").trim(),status:String(form.get("status")||"draft"),is_visible:form.get("is_visible")==="on",calendar_visible:form.get("calendar_visible")==="on",start_date:String(form.get("start_date")||"")||null,end_date:String(form.get("end_date")||"")||null,registration_opens_at:dateTime(form.get("registration_opens_at")),registration_closes_at:dateTime(form.get("registration_closes_at")),tracking_enabled:form.get("tracking_enabled")==="on",tracking_title:String(form.get("tracking_title")||"الورد اليومي").trim(),tracking_description:String(form.get("tracking_description")||"سجّل إنجاز وردك اليومي.").trim(),tracking_frequency:"daily",tracking_mode:String(form.get("tracking_mode")||"yes_no"),tracking_quantity_label:String(form.get("tracking_quantity_label")||"عدد الآيات").trim()};}
export async function saveInitiative(form:FormData){const {db,user}=await context();const data=payload(form);if(data.start_date&&data.end_date&&data.end_date<data.start_date)throw new Error("تاريخ نهاية المبادرة يجب أن يكون بعد تاريخ بدايتها.");if(!data.title)throw new Error("عنوان المبادرة مطلوب");const {data:row,error}=await db.from("initiatives").insert(data).select("id").single();if(error)throw new Error("تعذر حفظ المبادرة: "+error.message);const cover=await saveCover(db,row.id,form);if(cover){const {error:coverError}=await db.from("initiatives").update({cover_url:cover}).eq("id",row.id);if(coverError)throw new Error("تم رفع الغلاف لكن تعذّر ربطه بالمبادرة: "+coverError.message);}await syncCalendar(db,user.id,row.id,data.title,data.description,data.start_date,data.end_date,data.is_visible&&data.status!=="draft"&&data.calendar_visible,data.registration_closes_at);const {error:visibilityError}=await db.from("events").update({visibility:data.is_visible&&data.status!=="draft"&&data.calendar_visible?"public":"private"}).eq("initiative_id",row.id);if(visibilityError)throw new Error("تعذر تحديث ظهور مواعيد المبادرة: "+visibilityError.message);revalidatePath("/admin/initiatives");revalidatePath("/");revalidatePath("/initiatives");revalidatePath("/calendar");revalidatePath("/dashboard");}
export async function updateInitiative(id:string,form:FormData){const {db,user}=await context();const data=payload(form);if(data.start_date&&data.end_date&&data.end_date<data.start_date)throw new Error("تاريخ نهاية المبادرة يجب أن يكون بعد تاريخ بدايتها.");if(!data.title)throw new Error("عنوان المبادرة مطلوب");const {error}=await db.from("initiatives").update(data).eq("id",id);if(error)throw new Error("تعذر تحديث المبادرة: "+error.message);const cover=await saveCover(db,id,form);if(cover){const {error:coverError}=await db.from("initiatives").update({cover_url:cover}).eq("id",id);if(coverError)throw new Error("تم رفع الغلاف لكن تعذّر ربطه بالمبادرة: "+coverError.message);}await syncCalendar(db,user.id,id,data.title,data.description,data.start_date,data.end_date,data.is_visible&&data.status!=="draft"&&data.calendar_visible,data.registration_closes_at);const {error:visibilityError}=await db.from("events").update({visibility:data.is_visible&&data.status!=="draft"&&data.calendar_visible?"public":"private"}).eq("initiative_id",id);if(visibilityError)throw new Error("تعذر تحديث ظهور مواعيد المبادرة: "+visibilityError.message);revalidatePath("/admin/initiatives");revalidatePath("/");revalidatePath("/initiatives");revalidatePath("/initiatives/"+id);revalidatePath("/calendar");revalidatePath("/dashboard");}
export async function changeInitiativeStatus(id:string,status:"draft"|"published"|"closed"){const {db}=await context();const {error}=await db.from("initiatives").update({status}).eq("id",id);if(error)throw new Error(error.message);revalidatePath("/admin/initiatives");revalidatePath("/initiatives");}

export async function addInitiativeScheduleEvent(id:string,form:FormData){
 const {db,user}=await context();
 const {data:initiative}=await db.from("initiatives").select("is_visible,status,calendar_visible").eq("id",id).maybeSingle();if(!initiative)throw new Error("المبادرة غير موجودة");
 const title=String(form.get("event_title")||"").trim();
 const start=String(form.get("event_starts_at")||"").trim();
 const description=String(form.get("event_description")||"").trim();
 const end=String(form.get("event_ends_at")||"").trim();
 if(!title||!start)throw new Error("عنوان الموعد وتاريخه مطلوبان");
 const {error}=await db.from("events").insert({initiative_id:id,initiative_event_type:null,title,description,starts_at:new Date(start+"+03:00").toISOString(),ends_at:end?new Date(end+"+03:00").toISOString():null,visibility:initiative.is_visible&&initiative.status!=="draft"&&initiative.calendar_visible?"public":"private",created_by:user.id});
 if(error)throw new Error("تعذر إضافة الموعد: "+error.message);
 revalidatePath("/admin/initiatives");revalidatePath("/initiatives/"+id+"/calendar");revalidatePath("/calendar");revalidatePath("/dashboard");
}
export async function deleteInitiativeScheduleEvent(id:string,eventId:string){
 const {db}=await context();
 const {error}=await db.from("events").delete().eq("id",eventId).eq("initiative_id",id).is("initiative_event_type",null);
 if(error)throw new Error("تعذر حذف الموعد: "+error.message);
 revalidatePath("/admin/initiatives");revalidatePath("/initiatives/"+id+"/calendar");revalidatePath("/calendar");revalidatePath("/dashboard");
}

export async function setParticipantCompletion(participationId:string,completed:boolean){
 const {db}=await requireStaffPermission("manage_initiatives");
 const {error}=await db.from("initiative_participations").update({status:completed?"completed":"active",progress:completed?100:0}).eq("id",participationId);
 if(error)throw new Error("تعذّر تحديث حالة المشارك: "+error.message);
 revalidatePath("/admin/initiatives");
 revalidatePath("/initiatives");
 revalidatePath("/dashboard");
}

export async function addHarvestPeriod(initiativeId:string,form:FormData){
 const {db}=await context();
 const title=String(form.get("title")||"").trim();
 const type=String(form.get("harvest_type")||"secondary");
 const start=String(form.get("start_date")||"");
 const end=String(form.get("end_date")||"");
 if(!title||!start||!end)throw new Error("عنوان الحصاد وبدايته ونهايته مطلوبة.");
 if(end<start)throw new Error("نهاية فترة الحصاد يجب أن تأتي بعد بدايتها.");
 if(type!=="primary"&&type!=="secondary")throw new Error("نوع الحصاد غير صحيح.");
 const {error}=await db.from("initiative_harvest_periods").insert({initiative_id:initiativeId,title,harvest_type:type,start_date:start,end_date:end});
 if(error)throw new Error("تعذر حفظ فترة الحصاد: "+error.message);
 revalidatePath("/admin/initiatives/"+initiativeId+"/tracking");
}
export async function deleteHarvestPeriod(initiativeId:string,periodId:string){
 const {db}=await context();
 const {error}=await db.from("initiative_harvest_periods").delete().eq("id",periodId).eq("initiative_id",initiativeId);
 if(error)throw new Error("تعذر حذف فترة الحصاد: "+error.message);
 revalidatePath("/admin/initiatives/"+initiativeId+"/tracking");
}

export async function setParticipantScoreboardVisibility(initiativeId:string,participationId:string,currentlyHidden:boolean){const {db}=await context();const {error}=await db.from("initiative_participations").update({scoreboard_hidden:!currentlyHidden}).eq("id",participationId).eq("initiative_id",initiativeId);if(error)throw new Error("تعذر تحديث ظهور المشارك في سجل النقاط: "+error.message);revalidatePath("/admin/initiatives/"+initiativeId+"/tracking");revalidatePath("/initiatives/"+initiativeId);}
