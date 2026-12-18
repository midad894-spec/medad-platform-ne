"use server";

import {revalidatePath} from "next/cache";
import {requireStaffPermission} from "@/lib/admin-access";

function clean(form:FormData){
 const display_name=String(form.get("display_name")||"").trim();
 const affiliation=String(form.get("affiliation")||"").trim();
 const content=String(form.get("content")||"").trim();
 const sort_order=Number(form.get("sort_order")||0);
 if(display_name.length<2||display_name.length>100)throw new Error("اكتب اسمًا من حرفين إلى 100 حرف.");
 if(content.length<5||content.length>1200)throw new Error("الرأي يجب أن يكون بين 5 و1200 حرف.");
 if(!Number.isInteger(sort_order))throw new Error("ترتيب العرض غير صالح.");
 return {display_name,affiliation,content,sort_order};
}
export async function createReview(form:FormData){
 const {db}=await requireStaffPermission("manage_reviews");
 const {error}=await db.from("user_reviews").insert({...clean(form),is_published:form.get("is_published")==="on"});
 if(error)throw new Error("تعذّرت إضافة الرأي: "+error.message);
 revalidatePath("/admin/reviews");revalidatePath("/");
}
export async function updateReview(id:string,form:FormData){
 const {db}=await requireStaffPermission("manage_reviews");
 const {error}=await db.from("user_reviews").update({...clean(form),updated_at:new Date().toISOString()}).eq("id",id);
 if(error)throw new Error("تعذّر تعديل الرأي: "+error.message);
 revalidatePath("/admin/reviews");revalidatePath("/");
}
export async function setReviewPublished(id:string,is_published:boolean){
 const {db}=await requireStaffPermission("manage_reviews");
 const {error}=await db.from("user_reviews").update({is_published,updated_at:new Date().toISOString()}).eq("id",id);
 if(error)throw new Error(error.message);
 revalidatePath("/admin/reviews");revalidatePath("/");
}
export async function deleteReview(id:string){
 const {db}=await requireStaffPermission("manage_reviews");
 const {error}=await db.from("user_reviews").delete().eq("id",id);
 if(error)throw new Error(error.message);
 revalidatePath("/admin/reviews");revalidatePath("/");
}

export async function updateReviewSectionSettings(form:FormData){
 const {db}=await requireStaffPermission("manage_reviews");
 const section_eyebrow=String(form.get("section_eyebrow")||"").trim();
 const section_title=String(form.get("section_title")||"").trim();
 const section_description=String(form.get("section_description")||"").trim();
 const helper_text=String(form.get("helper_text")||"").trim();
 const is_enabled=form.get("is_enabled")==="on";
 if(!section_eyebrow||section_eyebrow.length>100||!section_title||section_title.length>180||!section_description||section_description.length>500||!helper_text||helper_text.length>240)throw new Error("تحقق من نصوص عنوان قسم الآراء ووصفه.");
 const {error}=await db.from("user_reviews_settings").upsert({id:true,section_eyebrow,section_title,section_description,helper_text,is_enabled,updated_at:new Date().toISOString()},{onConflict:"id"});
 if(error)throw new Error("تعذّر حفظ إعدادات قسم الآراء: "+error.message);
 revalidatePath("/admin/reviews");revalidatePath("/");
}
