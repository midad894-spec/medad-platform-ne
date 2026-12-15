"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
export async function completeAssignedTask(id:string){const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)redirect("/login");const {error}=await db.rpc("complete_my_task",{p_task_id:id});if(error)throw new Error("تعذر تحديث المهمة: "+error.message);revalidatePath("/dashboard");revalidatePath("/admin/operations");}
