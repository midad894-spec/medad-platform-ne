"use server";
import {revalidatePath} from "next/cache";import {redirect} from "next/navigation";import {createClient} from "@/lib/supabase/server";
export async function completeLesson(lessonId:string){const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)redirect("/login");const {error}=await db.from("lesson_progress").upsert({student_id:user.id,lesson_id:lessonId},{onConflict:"student_id,lesson_id"});if(error)throw new Error(error.message);revalidatePath("/dashboard");revalidatePath("/learn/"+lessonId);}
