"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";

async function requireAdmin(){
 const db=await createClient();
 const {data:{user}}=await db.auth.getUser();
 if(!user)redirect("/login");
 const {data}=await db.from("profiles").select("role").eq("id",user.id).single();
 if(data?.role!=="admin")redirect("/dashboard");
 return {db,user};
}

async function syncCourseCalendar(db:any,userId:string,id:string,title:string,description:string,start:string|null,end:string|null,visible:boolean){
 for(const [type,date] of [["start",start],["end",end]] as const){
  if(!date){const {error}=await db.from("events").delete().eq("course_id",id).eq("course_event_type",type);if(error)throw new Error("تعذّر تحديث تقويم الدورة: "+error.message);continue;}
  const {error}=await db.from("events").upsert({course_id:id,course_event_type:type,title:(type==="start"?"بداية الدورة: ":"ختام الدورة: ")+title,description:description||"موعد مرتبط بدورة من دورات مِداد.",starts_at:date,ends_at:null,visibility:visible?"public":"private",created_by:userId},{onConflict:"course_id,course_event_type"});
  if(error)throw new Error("تعذّر ربط موعد الدورة بالتقويم: "+error.message);
 }
}
export async function createCourse(form:FormData){
 const {db,user}=await requireAdmin();
 const title=String(form.get("title")||"").trim();
 const description=String(form.get("description")||"").trim();
 if(!title)throw new Error("عنوان الدورة مطلوب");
 const published=form.get("published")==="on";
 const parseDate=(key:string)=>{const value=String(form.get(key)||"").trim();if(!value)return null;const date=new Date(value+"+03:00");if(Number.isNaN(date.getTime()))throw new Error("موعد الدورة غير صالح.");return date.toISOString();};
 const starts_at=parseDate("starts_at"),ends_at=parseDate("ends_at");if(starts_at&&ends_at&&new Date(ends_at)<=new Date(starts_at))throw new Error("موعد نهاية الدورة يجب أن يكون بعد بدايتها.");
 const coverFile=form.get("cover_file");
 let cover_url:string|null=null;
 if(coverFile instanceof File&&coverFile.size>0){
  const allowed:Record<string,string>={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/avif":"avif"};
  const ext=allowed[coverFile.type];if(!ext)throw new Error("صيغة صورة الغلاف غير مدعومة.");
  if(coverFile.size>5*1024*1024)throw new Error("حجم صورة الغلاف يجب ألا يتجاوز 5 ميجابايت.");
  const path="courses/"+crypto.randomUUID()+"."+ext;
  const {error:uploadError}=await db.storage.from("homepage-course-covers").upload(path,coverFile,{contentType:coverFile.type,upsert:false});
  if(uploadError)throw new Error("تعذّر رفع غلاف الدورة: "+uploadError.message);
  cover_url=db.storage.from("homepage-course-covers").getPublicUrl(path).data.publicUrl;
 }
 const {data:created,error}=await db.from("courses").insert({
  title,description,level:String(form.get("level")||"عام"),
  category:String(form.get("category")||"عام"),
  duration_label:String(form.get("duration_label")||""),
  program_type:String(form.get("program_type")||"course"),
  cover_url,
  featured:form.get("featured")==="on",
  enrollment_open:form.get("enrollment_open")==="on",
  starts_at,ends_at,published,status:published?"published":"draft",created_by:user.id
 }).select("id").single();
 if(error)throw new Error("تعذّر إنشاء الدورة: "+error.message);
 await syncCourseCalendar(db,user.id,created.id,title,description,starts_at,ends_at,published);
 revalidatePath("/admin");revalidatePath("/courses");revalidatePath("/");revalidatePath("/calendar");
}

export async function toggleCourse(id:string,published:boolean){
 const {db}=await requireAdmin();
 const {error}=await db.from("courses").update({published,status:published?"published":"draft"}).eq("id",id);
 if(error)throw new Error(error.message);
 const {error:eventError}=await db.from("events").update({visibility:published?"public":"private"}).eq("course_id",id);if(eventError)throw new Error("تعذّر تحديث ظهور مواعيد الدورة: "+eventError.message);
 revalidatePath("/admin");revalidatePath("/courses");revalidatePath("/");revalidatePath("/calendar");
}

export async function toggleCourseEnrollment(id:string,open:boolean){
 const {db}=await requireAdmin();
 const {error}=await db.from("courses").update({enrollment_open:open}).eq("id",id);
 if(error)throw new Error("تعذّر تحديث التسجيل: "+error.message);
 revalidatePath("/admin");revalidatePath("/courses");revalidatePath(`/courses/${id}`);
}
