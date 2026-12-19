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

export async function createCourse(form:FormData){
 const {db,user}=await requireAdmin();
 const title=String(form.get("title")||"").trim();
 const description=String(form.get("description")||"").trim();
 if(!title)throw new Error("عنوان الدورة مطلوب");
 const published=form.get("published")==="on";\n const coverFile=form.get("cover_file");\n let cover_url:string|null=null;\n if(coverFile instanceof File&&coverFile.size>0){\n  const allowed:Record<string,string>={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/avif":"avif"};\n  const ext=allowed[coverFile.type];if(!ext)throw new Error("صيغة صورة الغلاف غير مدعومة.");\n  if(coverFile.size>5*1024*1024)throw new Error("حجم صورة الغلاف يجب ألا يتجاوز 5 ميجابايت.");\n  const path="courses/"+crypto.randomUUID()+"."+ext;\n  const {error:uploadError}=await db.storage.from("homepage-course-covers").upload(path,coverFile,{contentType:coverFile.type,upsert:false});\n  if(uploadError)throw new Error("تعذّر رفع غلاف الدورة: "+uploadError.message);\n  cover_url=db.storage.from("homepage-course-covers").getPublicUrl(path).data.publicUrl;\n }
 const {error}=await db.from("courses").insert({
  title,description,level:String(form.get("level")||"عام"),
  category:String(form.get("category")||"عام"),
  duration_label:String(form.get("duration_label")||""),
  program_type:String(form.get("program_type")||"course"),
  cover_url,
  featured:form.get("featured")==="on",
  enrollment_open:form.get("enrollment_open")==="on",
  published,status:published?"published":"draft",created_by:user.id
 });
 if(error)throw new Error("تعذّر إنشاء الدورة: "+error.message);
 revalidatePath("/admin");revalidatePath("/courses");
}

export async function toggleCourse(id:string,published:boolean){
 const {db}=await requireAdmin();
 const {error}=await db.from("courses").update({published,status:published?"published":"draft"}).eq("id",id);
 if(error)throw new Error(error.message);
 revalidatePath("/admin");revalidatePath("/courses");
}

export async function toggleCourseEnrollment(id:string,open:boolean){
 const {db}=await requireAdmin();
 const {error}=await db.from("courses").update({enrollment_open:open}).eq("id",id);
 if(error)throw new Error("تعذّر تحديث التسجيل: "+error.message);
 revalidatePath("/admin");revalidatePath("/courses");revalidatePath(`/courses/${id}`);
}
