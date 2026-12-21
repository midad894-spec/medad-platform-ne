"use server";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
export async function sendContactMessage(form:FormData){const name=String(form.get("name")||"").trim(),email=String(form.get("email")||"").trim(),subject=String(form.get("subject")||"").trim(),message=String(form.get("message")||"").trim();if(name.length<2||name.length>100||email.length<5||email.length>254||message.length<10||message.length>5000)throw new Error("راجع البيانات؛ يجب أن تكون الرسالة بين 10 و5000 حرف.");const db=await createClient();const {data:{user}}=await db.auth.getUser();const {error}=await db.from("contact_messages").insert({name,email,subject,message,user_id:user?.id||null});if(error)throw new Error("تعذر إرسال الرسالة الآن.");redirect("/contact?sent=1");}
