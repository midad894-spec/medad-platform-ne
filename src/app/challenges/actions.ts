"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
export async function updateMyChallengeProgress(form:FormData){const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)redirect("/login");const challenge_id=String(form.get("challenge_id")||""),progress=Number(form.get("progress")||0);if(!challenge_id||!Number.isInteger(progress)||progress<0)throw new Error("أدخل مقدار تقدم صحيحًا");const {error}=await db.rpc("update_challenge_progress",{p_challenge_id:challenge_id,p_progress:progress});if(error)throw new Error("تعذر تحديث التقدم: "+error.message);revalidatePath("/challenges");revalidatePath("/dashboard");}
