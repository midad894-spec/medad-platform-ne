"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";

export async function completeLesson(lessonId:string){
 const db=await createClient();
 const {data:{user}}=await db.auth.getUser();
 if(!user)redirect("/login");

 const {data:lesson,error:lessonError}=await db
  .from("lessons")
  .select("id,course_id")
  .eq("id",lessonId)
  .maybeSingle();
 if(lessonError||!lesson)throw new Error("الدرس غير موجود.");

 const {data:enrollment,error:enrollmentError}=await db
  .from("enrollments")
  .select("id,status")
  .eq("user_id",user.id)
  .eq("course_id",lesson.course_id)
  .eq("status","active")
  .maybeSingle();
 if(enrollmentError)throw new Error("تعذّر التحقق من تسجيلك في الدورة.");
 if(!enrollment)throw new Error("يجب أن تكون مسجلًا في الدورة قبل تسجيل إنجاز الدرس.");

 const {error}=await db.from("lesson_progress")
  .upsert({student_id:user.id,lesson_id:lessonId},{onConflict:"student_id,lesson_id"});
 if(error)throw new Error("تعذّر حفظ إنجاز الدرس: "+error.message);

 const {error:certificateError}=await db.rpc("issue_certificate_if_eligible",{p_course_id:lesson.course_id});
 if(certificateError)throw new Error("تعذّر تحديث استحقاق الشهادة: "+certificateError.message);

 revalidatePath("/dashboard");
 revalidatePath("/learn/"+lessonId);
}
