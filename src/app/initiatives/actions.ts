"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
export async function joinInitiative(form:FormData){const id=String(form.get("initiative_id")||"");if(!id)throw new Error("المبادرة غير محددة");const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)redirect("/login");const {error}=await db.from("initiative_participations").upsert({user_id:user.id,initiative_id:id,status:"active"},{onConflict:"user_id,initiative_id"});if(error)throw new Error("تعذر تسجيل المشاركة: "+error.message);revalidatePath("/initiatives");revalidatePath("/dashboard");}
