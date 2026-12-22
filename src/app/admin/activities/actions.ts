"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {requireStaffPermission} from "@/lib/admin-access";

function slugify(value:string){return value.trim().toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9\u0600-\u06ff]+/g,"-").replace(/^-|-$/g,"")||"activity";}
function dateTime(value:FormDataEntryValue|null){const v=String(value||"").trim();return v?new Date(v+"+03:00").toISOString():null;}
async function admin(){return requireStaffPermission("manage_operations");}
export async function createActivityKind(form:FormData){
 const {db}=await admin();const name=String(form.get("name")||"").trim();const description=String(form.get("description")||"").trim();const mode=String(form.get("interaction_mode")||"completion");
 if(!name)throw new Error("اسم نوع النشاط مطلوب");
 if(!["answer","completion","none"].includes(mode))throw new Error("نوع التفاعل غير صالح");
 const {error}=await db.from("activity_kinds").insert({name,slug:slugify(name),description,interaction_mode:mode,is_active:true});
 if(error)throw new Error("تعذر إضافة نوع النشاط: "+error.message);
 revalidatePath("/admin/activities");revalidatePath("/activities");redirect("/admin/activities?saved=1");
}
export async function saveActivity(form:FormData){
 const {db}=await admin();const {data:{user}}=await db.auth.getUser();if(!user)redirect("/login");
 const id=String(form.get("activity_id")||"");const kind_id=String(form.get("kind_id")||"");const title=String(form.get("title")||"").trim();const description=String(form.get("description")||"").trim();const prompt=String(form.get("prompt")||"").trim();const course_id=String(form.get("course_id")||"")||null;
 const starts_at=dateTime(form.get("starts_at"));const ends_at=dateTime(form.get("ends_at"));const rawOptions=String(form.get("options")||"").split("\n").map(x=>x.trim()).filter(Boolean).slice(0,12);
 if(!kind_id||!title)throw new Error("اختر نوع النشاط واكتب عنوانه.");
 if(starts_at&&ends_at&&new Date(ends_at)<new Date(starts_at))throw new Error("موعد الانتهاء يجب أن يكون بعد موعد البداية.");
 const payload={kind_id,title,description,prompt,options:rawOptions,course_id,starts_at,ends_at,is_published:form.get("is_published")==="on",is_visible:form.get("is_visible")==="on",updated_at:new Date().toISOString()};
 let activityId=id;
 if(id){const {error}=await db.from("activities").update(payload).eq("id",id);if(error)throw new Error("تعذر تحديث النشاط: "+error.message);}
 else {const {data,error}=await db.from("activities").insert({...payload,created_by:user.id}).select("id").single();if(error)throw new Error("تعذر إنشاء النشاط: "+error.message);activityId=data.id;}
 if(!course_id&&starts_at){
  const {error}=await db.from("events").upsert({activity_id:activityId,activity_event_type:"activity",title,description:description||"نشاط من أنشطة مِداد.",starts_at,ends_at,visibility:payload.is_published&&payload.is_visible?"public":"private",created_by:user.id},{onConflict:"activity_id,activity_event_type"});
  if(error)throw new Error("حُفظ النشاط لكن تعذر ربطه بالتقويم العام: "+error.message);
 }else{
  const {error}=await db.from("events").delete().eq("activity_id",activityId).eq("activity_event_type","activity");
  if(error)throw new Error("تعذر تحديث ربط النشاط بالتقويم: "+error.message);
 }
 revalidatePath("/admin/activities");revalidatePath("/activities");revalidatePath("/calendar");revalidatePath("/dashboard");redirect("/admin/activities?saved=1");
}
export async function submitActivity(activityId:string,form:FormData){
 const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)redirect("/login");
 const {data:activity,error:lookupError}=await db.from("activities").select("id,kind_id,course_id,starts_at,ends_at,is_published,is_visible,activity_kinds(interaction_mode)").eq("id",activityId).maybeSingle();
 if(lookupError||!activity||!activity.is_published||!activity.is_visible)throw new Error("هذا النشاط غير متاح الآن.");
 if(activity.starts_at&&new Date(activity.starts_at).getTime()>Date.now())throw new Error("لم يبدأ النشاط بعد.");
 if(activity.ends_at&&new Date(activity.ends_at).getTime()<Date.now())throw new Error("انتهى وقت النشاط.");
 const mode=(activity as any).activity_kinds?.interaction_mode;
 const response=String(form.get("response")||"").trim().slice(0,3000);
 if(mode==="answer"&&!response)throw new Error("اكتب إجابتك أولًا.");
 const {error}=await db.from("activity_submissions").upsert({activity_id:activityId,user_id:user.id,response:mode==="answer"?response:null,completed:mode==="completion"||mode==="none",updated_at:new Date().toISOString()},{onConflict:"activity_id,user_id"});
 if(error)throw new Error("تعذر تسجيل مشاركتك: "+error.message);
 revalidatePath("/activities");revalidatePath("/activities/"+activityId);revalidatePath("/dashboard");
}

export async function deleteActivity(id:string){
 const {db}=await admin();
 const {error:eventError}=await db.from("events").delete().eq("activity_id",id);
 if(eventError)throw new Error("تعذّر حذف موعد النشاط من التقويم: "+eventError.message);
 const {error}=await db.from("activities").delete().eq("id",id);
 if(error)throw new Error("تعذّر حذف النشاط: "+error.message);
 revalidatePath("/admin/activities");revalidatePath("/activities");revalidatePath("/calendar");revalidatePath("/dashboard");
 redirect("/admin/activities?deleted=1");
}
