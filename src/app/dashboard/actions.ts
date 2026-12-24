"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
export async function startAssignedTask(id:string){const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)redirect("/login");const {error}=await db.rpc("start_my_task",{p_task_id:id});if(error)throw new Error("تعذر استلام المهمة: "+error.message);revalidatePath("/dashboard");revalidatePath("/admin/operations");}
export async function addAssignedTaskUpdate(id:string,form:FormData){const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)redirect("/login");const body=String(form.get("body")||"").trim();if(body.length<2||body.length>3000)throw new Error("اكتب تحديثًا بين حرفين و3000 حرف.");const {error}=await db.rpc("add_my_task_update",{p_task_id:id,p_body:body});if(error)throw new Error("تعذر حفظ التحديث: "+error.message);revalidatePath("/dashboard");revalidatePath("/admin/operations");}
export async function completeAssignedTask(id:string){const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)redirect("/login");const {error}=await db.rpc("complete_my_task",{p_task_id:id});if(error)throw new Error("تعذر تحديث المهمة: "+error.message);revalidatePath("/dashboard");revalidatePath("/admin/operations");}
