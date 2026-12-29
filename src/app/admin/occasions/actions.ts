"use server";
import {revalidatePath} from "next/cache";
import {requireRootAdmin} from "@/lib/admin-access";
export async function setActiveOccasion(occasion:string){
 const allowed=["none","ramadan","eid_fitr","eid_adha"];
 if(!allowed.includes(occasion))throw new Error("المناسبة المختارة غير معروفة.");
 const {db,user}=await requireRootAdmin();
 const {error}=await db.from("platform_occasion_settings").upsert({
  id:true,active_occasion:occasion,updated_at:new Date().toISOString(),updated_by:user.id
 },{onConflict:"id"});
 if(error)throw new Error("تعذّر حفظ المناسبة: "+error.message);
 revalidatePath("/", "layout");
}
