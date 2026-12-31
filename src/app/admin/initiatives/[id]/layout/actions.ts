"use server";
import {revalidatePath} from "next/cache";
import {requireStaffPermission} from "@/lib/admin-access";
export async function saveInitiativePageLayout(initiativeId:string,form:FormData){
 const {db}=await requireStaffPermission("manage_initiatives");
 const {data:initiative}=await db.from("initiatives").select("tracking_mode").eq("id",initiativeId).maybeSingle();
 if(!initiative)throw new Error("المبادرة غير موجودة.");
 const commonKeys=["cover","welcome","certificate","calendar_links","stats","join_date","checkin","activity_log","points_board"];
 const keys=initiative.tracking_mode==="nightly"?["hero","cover","welcome","certificate","calendar_links","stats","join_date","checkin","nightly_schedule","harvest","activity_log","points_board"]:commonKeys;
 const values=keys.map(key=>Number(form.get("order_"+key)));
 if(values.some(v=>!Number.isInteger(v)||v<1||v>keys.length)||new Set(values).size!==keys.length)throw new Error("تحقق من ترتيب جميع الأقسام.");
 const section_order=[...keys].sort((a,b)=>values[keys.indexOf(a)]-values[keys.indexOf(b)]);
 const hidden_sections=keys.filter(key=>form.get("visible_"+key)!=="on");
 const theme=String(form.get("theme")||"olive");
 if(!["olive","classic","warm"].includes(theme))throw new Error("اختيار الألوان غير صحيح.");
 const {error}=await db.from("initiative_page_settings").upsert({initiative_id:initiativeId,section_order,hidden_sections,theme,updated_at:new Date().toISOString()},{onConflict:"initiative_id"});
 if(error)throw new Error("تعذر حفظ إعدادات صفحة المبادرة: "+error.message);
 revalidatePath("/admin/initiatives");
 revalidatePath("/admin/initiatives/"+initiativeId+"/layout");
 revalidatePath("/initiatives/"+initiativeId);
}
