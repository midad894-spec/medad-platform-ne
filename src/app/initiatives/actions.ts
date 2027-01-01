"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";

export async function joinInitiative(form: FormData) {
  const id = String(form.get("initiative_id") || "");
  if (!id) throw new Error("المبادرة غير محددة");

  const db = await createClient();
  const {data: {user}} = await db.auth.getUser();
  if (!user) redirect("/login");

  // Existing participants must always be able to resume their initiative, even after registration closes.
  const {data: existingParticipation,error: participationLookupError} = await db
    .from("initiative_participations")
    .select("id,status")
    .eq("initiative_id",id)
    .eq("user_id",user.id)
    .maybeSingle();
  if(participationLookupError) throw new Error("تعذّر التحقق من مشاركتك في المبادرة.");
  if(existingParticipation) redirect("/initiatives/"+id);

  // Validate eligibility on the server; never rely on the public page's button state.
  const {data: initiative,error: lookupError} = await db
    .from("initiatives")
    .select("id,status,is_visible,end_date,registration_opens_at,registration_closes_at")
    .eq("id",id)
    .maybeSingle();
  if(lookupError) throw new Error("تعذّر التحقق من حالة المبادرة.");
  if(!initiative||!initiative.is_visible||initiative.status!=="published")
    throw new Error("هذه المبادرة غير متاحة للتسجيل.");

  const now=Date.now();
  if(initiative.end_date){
    const endOfDay=new Date(initiative.end_date+"T23:59:59.999+03:00").getTime();
    if(endOfDay<now) throw new Error("انتهت المبادرة، ولا يمكن الانضمام إليها الآن.");
  }
  if(initiative.registration_opens_at&&new Date(initiative.registration_opens_at).getTime()>now)
    throw new Error("لم يحن موعد فتح التسجيل في هذه المبادرة بعد.");
  if(initiative.registration_closes_at&&new Date(initiative.registration_closes_at).getTime()<=now)
    throw new Error("انتهى التسجيل في هذه المبادرة.");

  const {error} = await db.from("initiative_participations").insert({
    user_id: user.id,
    initiative_id: id,
    status: "active",
  });

  // A repeated click must not turn an existing participation into an error.
  if (error && error.code !== "23505") {
    throw new Error("تعذر تسجيل المشاركة: " + error.message);
  }

  revalidatePath("/initiatives");
  revalidatePath("/initiatives/"+id);
  revalidatePath("/dashboard");
}
