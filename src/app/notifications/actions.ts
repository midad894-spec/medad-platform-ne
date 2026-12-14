"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
export async function markNotificationRead(notificationId:string){
 const db=await createClient();
 const {data:{user}}=await db.auth.getUser();
 if(!user)redirect("/login");
 const {error}=await db.from("notification_reads").upsert(
  {notification_id:notificationId,user_id:user.id,read_at:new Date().toISOString()},
  {onConflict:"notification_id,user_id"}
 );
 if(error)throw new Error("تعذر تحديث حالة الإشعار: "+error.message);
 revalidatePath("/notifications");revalidatePath("/dashboard");
}
