"use server";
import {revalidatePath} from "next/cache";
import {requireRootAdmin} from "@/lib/admin-access";
const fields=["hero_eyebrow","hero_title","hero_description","about_title","about_description","features_eyebrow","features_title","features_description","journey_eyebrow","journey_title","cta_title","cta_description"] as const;
export async function saveHomepageContent(form:FormData){
 const {db}=await requireRootAdmin();
 const {data:existing}=await db.from("homepage_settings").select("content").eq("id",true).maybeSingle();
 const content={...(existing?.content||{})} as Record<string,unknown>;
 for(const key of fields){const value=String(form.get(key)||"").trim();if(!value||value.length>1200)throw new Error("يرجى ملء جميع الحقول بنص لا يتجاوز 1200 حرف.");content[key]=value;}
 const orderRaw=String(form.get("section_order")||"").split(",").map(x=>x.trim()).filter(Boolean);
 const allowed=["reviews","about","features","journey","cta"];
 if(orderRaw.length!==allowed.length||new Set(orderRaw).size!==allowed.length||orderRaw.some(x=>!allowed.includes(x)))throw new Error("ترتيب الأقسام غير صحيح. اكتب الأقسام الخمسة مرة واحدة.");
 content.section_order=orderRaw;
 content.visible_sections=allowed.filter(key=>form.get("show_"+key)==="on");
 const pillars=Array.from({length:8},(_,i)=>({title:String(form.get("pillar_title_"+i)||"").trim(),text:String(form.get("pillar_text_"+i)||"").trim()}));
 const stages=Array.from({length:4},(_,i)=>({title:String(form.get("stage_title_"+i)||"").trim(),text:String(form.get("stage_text_"+i)||"").trim()}));
 if(pillars.some(x=>!x.title||!x.text)||stages.some(x=>!x.title||!x.text))throw new Error("أكمل عناوين وأوصاف بطاقات المزايا وخطوات الرحلة.");
 content.pillars=pillars;content.stages=stages;
 const {error}=await db.from("homepage_settings").upsert({id:true,content:content as any,updated_at:new Date().toISOString()},{onConflict:"id"});
 if(error)throw new Error("تعذّر حفظ الصفحة الرئيسية: "+error.message);
 revalidatePath("/");revalidatePath("/admin/homepage");
}
