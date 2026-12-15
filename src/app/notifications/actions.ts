"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";

async function getCurrentUser(){
 const db=await createClient();
 const {data:{user}}=await db.auth.getUser();
 if(!user)redirect("/login");
 return {db,user};
}

export async function markNotificationRead(notificationId:string){
 const {db,user}=await getCurrentUser();
 const {data:notification,error:readError}=await db.from("notifications")
  .select("id").eq("id",notificationId).eq("is_published",true)
  .or("recipient_id.is.null,recipient_id.eq."+user.id).maybeSingle();
 if(readError||!notification)throw new Error("الإشعار غير متاح لحسابك.");
 const {error}=await db.from("notification_reads").upsert(
  {notification_id:notificationId,user_id:user.id,read_at:new Date().toISOString()},
  {onConflict:"notification_id,user_id"}
 );
 if(error)throw new Error("تعذر تحديث حالة الإشعار: "+error.message);
 revalidatePath("/notifications");revalidatePath("/dashboard");
}

export async function markAllNotificationsRead(){
 const {db,user}=await getCurrentUser();
 const {data:notifications,error:notificationsError}=await db.from("notifications")
  .select("id").eq("is_published",true)
  .or("recipient_id.is.null,recipient_id.eq."+user.id)
  .order("created_at",{ascending:false}).limit(100);
 if(notificationsError)throw new Error("تعذر تحميل الإشعارات.");
 if(!notifications?.length)return;
 const readAt=new Date().toISOString();
 const receipts=notifications.map((item:any)=>({
  notification_id:item.id,user_id:user.id,read_at:readAt
 }));
 const {error}=await db.from("notification_reads").upsert(receipts,{onConflict:"notification_id,user_id"});
 if(error)throw new Error("تعذر تحديد الإشعارات كمقروءة: "+error.message);
 revalidatePath("/notifications");revalidatePath("/dashboard");
}
