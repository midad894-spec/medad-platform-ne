"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
async function admin(){const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)redirect("/login");const {data:p}=await db.from("profiles").select("role").eq("id",user.id).single();if(p?.role!=="admin")redirect("/dashboard");return db;}
export async function saveFAQ(form:FormData){const db=await admin();const question=String(form.get("question")||"").trim(),answer=String(form.get("answer")||"").trim();if(!question||!answer)throw new Error("السؤال والإجابة مطلوبان");const {error}=await db.from("faqs").insert({question,answer,sort_order:Number(form.get("sort_order")||0),is_published:form.get("is_published")==="on"});if(error)throw new Error(error.message);revalidatePath("/admin/support");revalidatePath("/faq");}
export async function updateFAQ(id:string,is_published:boolean){const db=await admin();const {error}=await db.from("faqs").update({is_published}).eq("id",id);if(error)throw new Error(error.message);revalidatePath("/admin/support");revalidatePath("/faq");}
export async function updateContactStatus(id:string,status:"open"|"replied"|"closed"){const db=await admin();const {error}=await db.from("contact_messages").update({status,updated_at:new Date().toISOString()}).eq("id",id);if(error)throw new Error(error.message);revalidatePath("/admin/support");}
