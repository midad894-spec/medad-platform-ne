"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
export async function saveDailyLog(initiativeId:string,form:FormData){
 const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)redirect("/login");
 const note=String(form.get("note")||"").trim().slice(0,500);
 const completed=String(form.get("completed")||"yes")==="yes";
 const quantityRaw=String(form.get("quantity")||"").trim().replace(/[٠-٩]/g,d=>String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[۰-۹]/g,d=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
 const quantity=quantityRaw===""?null:Number(quantityRaw);
 if(quantity!==null&&(!Number.isInteger(quantity)||quantity<0||quantity>100000))throw new Error("أدخل عددًا صحيحًا بين صفر و100000.");
 const [{data:initiative},{data:participation}]=await Promise.all([
  db.from("initiatives").select("id,tracking_enabled,is_visible,status,tracking_mode,start_date,end_date").eq("id",initiativeId).maybeSingle(),
  db.from("initiative_participations").select("id").eq("initiative_id",initiativeId).eq("user_id",user.id).eq("status","active").maybeSingle()
 ]);
 if(!initiative||!initiative.tracking_enabled||!participation)throw new Error("المتابعة غير متاحة لهذه المشاركة.");
 const timeZone=String(form.get("timeZone")||"UTC");
 let today:string;
 try{
  const parts=new Intl.DateTimeFormat("en-CA",{timeZone,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",hourCycle:"h23"}).formatToParts(new Date());
  const get=(type:string)=>parts.find(part=>part.type===type)?.value||"";
  const year=Number(get("year")),month=Number(get("month")),day=Number(get("day")),hour=Number(get("hour"));
  const localDate=new Date(Date.UTC(year,month-1,day-(hour<17?1:0)));
  today=localDate.toISOString().slice(0,10);
 }catch{throw new Error("تعذر تحديد التوقيت المحلي. أعد تحميل الصفحة وحاول مرة أخرى.");}
 if(initiative.start_date&&today<initiative.start_date)throw new Error("لم يبدأ موعد المقرر اليومي لهذه المبادرة بعد.");
 if(initiative.end_date&&today>initiative.end_date)throw new Error("انتهت مدة المبادرة، وأُغلقت المتابعة اليومية.");
 const mode=initiative.tracking_mode||"yes_no";
 if(mode==="nightly"&&completed&&quantity===null)throw new Error("أدخل عدد الآيات التي قرأتها الليلة.");
 if(mode==="nightly"&&completed&&quantity===0)throw new Error("إذا أقمت الليل فأدخل عدد الآيات التي قرأتها.");
 const finalCompleted=mode==="nightly"?completed:(mode==="quantity"?(quantity||0)>0:completed);
 const finalQuantity=mode==="yes_no"?null:(mode==="nightly"?(completed?quantity:0):quantity);
 const {error}=await db.from("initiative_daily_logs").upsert({participation_id:participation.id,initiative_id:initiativeId,user_id:user.id,log_date:new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Qatar",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date()),completed:finalCompleted,quantity:finalQuantity,note},{onConflict:"participation_id,log_date"});
 if(error)throw new Error("تعذر تسجيل متابعة اليوم: "+error.message);
 revalidatePath("/initiatives/"+initiativeId);revalidatePath("/dashboard");
}
