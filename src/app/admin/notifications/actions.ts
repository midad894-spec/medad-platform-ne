"use server";
import {revalidatePath} from "next/cache";
import {requireStaffPermission} from "@/lib/admin-access";
async function requireAdmin(){return requireStaffPermission("manage_notifications");}
export async function createNotification(form:FormData){
 const {db,user}=await requireAdmin();
 const title=String(form.get("title")||"").trim(),body=String(form.get("body")||"").trim(),recipient=String(form.get("recipient_id")||"").trim()||null,href=String(form.get("href")||"").trim()||null,kind=String(form.get("kind")||"general"),is_published=form.get("is_published")==="on";
 if(title.length<2||title.length>180||!body||body.length>5000)throw new Error("راجع العنوان ونص الإشعار.");
 if(href&&(!href.startsWith("/")||href.startsWith("//")))throw new Error("الرابط يجب أن يكون مسارًا داخليًا يبدأ بعلامة /.");
 if(!["general","course","certificate","task","initiative","system"].includes(kind))throw new Error("نوع الإشعار غير صالح.");
 if(recipient){const {data:target,error:targetError}=await db.from("profiles").select("id").eq("id",recipient).maybeSingle();if(targetError||!target)throw new Error("العضو المحدد غير موجود.");}
 const {error}=await db.from("notifications").insert({title,body,recipient_id:recipient,href,kind,is_published,created_by:user.id});
 if(error)throw new Error("تعذر حفظ الإشعار: "+error.message);
 revalidatePath("/admin/notifications");revalidatePath("/notifications");revalidatePath("/dashboard");
}
export async function editNotification(id:string,form:FormData){
 const {db}=await requireAdmin();const title=String(form.get("title")||"").trim(),body=String(form.get("body")||"").trim(),href=String(form.get("href")||"").trim()||null;
 if(title.length<2||title.length>180||!body||body.length>5000)throw new Error("راجع العنوان ونص الرسالة.");
 if(href&&(!href.startsWith("/")||href.startsWith("//")))throw new Error("الرابط يجب أن يكون مسارًا داخليًا.");
 const {error}=await db.from("notifications").update({title,body,href}).eq("id",id);
 if(error)throw new Error("تعذر تعديل الرسالة: "+error.message);
 revalidatePath("/admin/notifications");revalidatePath("/notifications");revalidatePath("/dashboard");
}
export async function hideNotificationFromAdmin(id:string){const {db}=await requireAdmin();const {error}=await db.from("notifications").update({admin_hidden_at:new Date().toISOString()}).eq("id",id);if(error)throw new Error(error.message);revalidatePath("/admin/notifications");}
export async function deleteNotificationEverywhere(id:string){const {db}=await requireAdmin();const {error}=await db.from("notifications").delete().eq("id",id);if(error)throw new Error(error.message);revalidatePath("/admin/notifications");revalidatePath("/notifications");revalidatePath("/dashboard");}
export async function toggleNotification(id:string,is_published:boolean){
 const {db}=await requireAdmin();const {error}=await db.from("notifications").update({is_published}).eq("id",id);
 if(error)throw new Error("تعذر تحديث الإشعار: "+error.message);
 revalidatePath("/admin/notifications");revalidatePath("/notifications");revalidatePath("/dashboard");
}
