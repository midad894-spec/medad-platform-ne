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
 const published=form.get("published")==="on";
 const {error}=await db.from("courses").insert({
  title,description,level:String(form.get("level")||"عام"),
  category:String(form.get("category")||"عام"),
  duration_label:String(form.get("duration_label")||""),
  program_type:String(form.get("program_type")||"course"),
  cover_url:String(form.get("cover_url")||"")||null,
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
