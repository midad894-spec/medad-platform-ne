"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
async function admin(){const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)redirect("/login");const {data:p}=await db.from("profiles").select("role").eq("id",user.id).single();if(p?.role!=="admin")redirect("/dashboard");return db;}
export async function saveInitiative(form:FormData){const db=await admin();const title=String(form.get("title")||"").trim();if(!title)throw new Error("عنوان المبادرة مطلوب");const payload={title,description:String(form.get("description")||"").trim(),status:String(form.get("status")||"draft"),start_date:String(form.get("start_date")||"")||null,end_date:String(form.get("end_date")||"")||null};const {error}=await db.from("initiatives").insert(payload);if(error)throw new Error("تعذر حفظ المبادرة: "+error.message);revalidatePath("/admin/initiatives");revalidatePath("/initiatives");}
export async function changeInitiativeStatus(id:string,status:"draft"|"published"|"closed"){const db=await admin();const {error}=await db.from("initiatives").update({status}).eq("id",id);if(error)throw new Error(error.message);revalidatePath("/admin/initiatives");revalidatePath("/initiatives");}
