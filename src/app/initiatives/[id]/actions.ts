"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
export async function saveDailyLog(initiativeId:string,form:FormData){
 const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)redirect("/login");
 const note=String(form.get("note")||"").trim().slice(0,500);
 const [{data:initiative},{data:participation}]=await Promise.all([
  db.from("initiatives").select("id,tracking_enabled,is_visible,status").eq("id",initiativeId).maybeSingle(),
  db.from("initiative_participations").select("id").eq("initiative_id",initiativeId).eq("user_id",user.id).eq("status","active").maybeSingle()
 ]);
 if(!initiative||!initiative.tracking_enabled||!participation)throw new Error("المتابعة غير متاحة لهذه المشاركة.");
 const {error}=await db.from("initiative_daily_logs").upsert({participation_id:participation.id,initiative_id:initiativeId,user_id:user.id,log_date:new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Qatar",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date()),completed:true,note},{onConflict:"participation_id,log_date"});
 if(error)throw new Error("تعذر تسجيل الورد اليومي: "+error.message);
 revalidatePath("/initiatives/"+initiativeId);revalidatePath("/dashboard");
}
