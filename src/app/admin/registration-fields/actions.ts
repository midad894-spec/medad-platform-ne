"use server";
import {revalidatePath} from "next/cache";
import {requireStaffPermission} from "@/lib/admin-access";
const builtin=["age","nationality","gender","residence_country","phone"];
export async function saveRegistrationFields(form:FormData){
 const {db,user}=await requireStaffPermission("manage_students");
 const keys=form.getAll("field_keys").map(String);
 if(keys.length>30||new Set(keys).size!==keys.length)throw new Error("عدد الحقول أو مفاتيحها غير صالح.");
 const fields=keys.map(key=>{
  if(!/^(age|nationality|gender|residence_country|phone|custom_[a-z0-9_]+)$/.test(key))throw new Error("مفتاح حقل غير صالح.");
  const label=String(form.get("label_"+key)||"").trim();
  if(!label||label.length>60)throw new Error("اسم كل حقل مطلوب وألا يتجاوز 60 حرفًا.");
  const type=String(form.get("type_"+key)||"text");
  if(!["age","country","gender","phone","text","number"].includes(type))throw new Error("نوع حقل غير مدعوم.");
  return {key,label,type,enabled:form.get("enabled_"+key)==="on",required:form.get("required_"+key)==="on",builtin:builtin.includes(key)};
 });
 // Accept checkbox values emitted by the client editor through hidden flags.
 const visible=keys.map(key=>({...fields.find(f=>f.key===key)!,enabled:form.get("enabled_"+key)==="on",required:form.get("required_"+key)==="on"}));
 const {error}=await db.from("registration_form_settings").upsert({id:true,fields:visible,updated_at:new Date().toISOString(),updated_by:user.id},{onConflict:"id"});
 if(error)throw new Error("تعذّر حفظ نموذج التسجيل: "+error.message);
 revalidatePath("/admin/registration-fields");revalidatePath("/register");
}
