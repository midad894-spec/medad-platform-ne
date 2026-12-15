"use server";
import {revalidatePath} from "next/cache";
import {requireStaffPermission} from "@/lib/admin-access";

const clean=(form:FormData,key:string,fallback="")=>String(form.get(key)??fallback).trim();

export async function saveCourse(id:string|null,form:FormData){
 const {db,user}=await requireStaffPermission("manage_courses");
 const title=clean(form,"title");
 if(!title)throw new Error("عنوان الدورة مطلوب.");
 const published=form.get("published")==="on";
 const values={
  title,
  slug:clean(form,"slug")||null,
  description:clean(form,"description")||null,
  cover_url:clean(form,"cover_url")||null,
  level:clean(form,"level","عام")||"عام",
  category:clean(form,"category","عام")||"عام",
  duration_label:clean(form,"duration_label"),
  program_type:clean(form,"program_type","course")||"course",
  featured:form.get("featured")==="on",
  enrollment_open:form.get("enrollment_open")==="on",
  published,
  status:published?"published":"draft",
  updated_at:new Date().toISOString()
 };
 if(id){
  const {error}=await db.from("courses").update(values).eq("id",id);
  if(error)throw new Error("تعذّر حفظ بيانات الدورة: "+error.message);
 }else{
  const {error}=await db.from("courses").insert({...values,created_by:user.id});
  if(error)throw new Error("تعذّر إنشاء الدورة: "+error.message);
 }
 revalidatePath("/admin");
 revalidatePath("/admin/courses");
 if(id)revalidatePath("/admin/courses/"+id);
 revalidatePath("/courses");
 if(id)revalidatePath("/courses/"+id);
}
