"use server";
import {revalidatePath} from "next/cache";
import {requireStaffPermission} from "@/lib/admin-access";
async function admin(){return (await requireStaffPermission("manage_announcements")).db;}
export async function saveAnnouncement(form:FormData){const db=await admin();const title=String(form.get("title")||"").trim(),content=String(form.get("content")||"").trim();if(!title||!content)throw new Error("العنوان والمحتوى مطلوبان");const {error}=await db.from("announcements").insert({title,content,is_published:form.get("is_published")==="on"});if(error)throw new Error("تعذر حفظ الإعلان: "+error.message);revalidatePath("/admin/announcements");revalidatePath("/announcements");}
export async function toggleAnnouncement(id:string,is_published:boolean){const db=await admin();const {error}=await db.from("announcements").update({is_published}).eq("id",id);if(error)throw new Error(error.message);revalidatePath("/admin/announcements");revalidatePath("/announcements");}

export async function deleteAnnouncement(id:string){const db=await admin();const {error}=await db.from("announcements").delete().eq("id",id);if(error)throw new Error("تعذّر حذف الإعلان: "+error.message);revalidatePath("/admin/announcements");revalidatePath("/announcements");revalidatePath("/dashboard");}
