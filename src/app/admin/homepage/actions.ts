"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {requireStaffPermission} from "@/lib/admin-access";
const fields=["hero_eyebrow","hero_title","hero_description","about_title","about_description","features_eyebrow","features_title","features_description","journey_eyebrow","journey_title","cta_title","cta_description"] as const;
function text(form:FormData,key:string){return String(form.get(key)||"").trim();}
function qatarDate(value:string,label:string){const date=new Date(value+"+03:00");if(Number.isNaN(date.getTime()))throw new Error("تاريخ "+label+" غير صالح.");return date.toISOString();}
function safeMessage(error:unknown){return error instanceof Error?error.message:"حدث خطأ غير متوقع أثناء الحفظ.";}
export async function saveHomepageContent(form:FormData){
 const {db}=await requireStaffPermission("manage_homepage");let failure="";
 try{
  const {data:existing,error:readError}=await db.from("homepage_settings").select("content").eq("id",true).maybeSingle();
  if(readError)throw new Error("تعذّر قراءة الإعدادات الحالية: "+readError.message);
  const content={...(existing?.content||{})} as Record<string,unknown>;
  for(const key of fields){const value=text(form,key);if(!value||value.length>1200)throw new Error("يرجى ملء جميع الحقول بنص لا يتجاوز 1200 حرف.");content[key]=value;}
  const orderRaw=text(form,"section_order").split(",").map(x=>x.trim()).filter(Boolean);
  const allowed=["courses","initiatives","calendar","reviews","about","features","journey","cta"];
  if(orderRaw.length!==allowed.length||new Set(orderRaw).size!==allowed.length||orderRaw.some(x=>!allowed.includes(x)))throw new Error("ترتيب الأقسام غير صحيح. أعد ترتيب الأقسام ثم حاول الحفظ.");
  content.section_order=orderRaw;
  const carouselInterval=Number(form.get("carousel_interval_seconds")||6);
  if(!Number.isInteger(carouselInterval)||carouselInterval<3||carouselInterval>30)throw new Error("مدة التقليب يجب أن تكون بين 3 و30 ثانية.");
  content.carousel_interval_seconds=carouselInterval;
  content.visible_sections=allowed.filter(key=>form.get("show_"+key)==="on");
  const pillars=Array.from({length:8},(_,i)=>({title:text(form,"pillar_title_"+i),text:text(form,"pillar_text_"+i)}));
  const stages=Array.from({length:4},(_,i)=>({title:text(form,"stage_title_"+i),text:text(form,"stage_text_"+i)}));
  if(pillars.some(x=>!x.title||!x.text)||stages.some(x=>!x.title||!x.text))throw new Error("أكمل عناوين وأوصاف بطاقات المزايا وخطوات الرحلة.");
  content.pillars=pillars;content.stages=stages;
  const selected=Array.from(new Set(form.getAll("featured_course_ids").map(String).filter(Boolean)));
  if(selected.length){const {data:valid,error}=await db.from("courses").select("id").in("id",selected).eq("published",true);if(error)throw new Error("تعذّر التحقق من الدورات المختارة: "+error.message);if((valid||[]).length!==selected.length)throw new Error("توجد دورة مختارة غير منشورة أو لم تعد متاحة.");}
  content.featured_course_ids=selected;
  const selectedInitiatives=Array.from(new Set(form.getAll("featured_initiative_ids").map(String).filter(Boolean)));
  if(selectedInitiatives.length){const {data:valid,error}=await db.from("initiatives").select("id").in("id",selectedInitiatives).in("status",["published","closed"]).eq("is_visible",true);if(error)throw new Error("تعذّر التحقق من المبادرات المختارة: "+error.message);if((valid||[]).length!==selectedInitiatives.length)throw new Error("توجد مبادرة مختارة غير منشورة أو مخفية.");}
  content.featured_initiative_ids=selectedInitiatives;
  const footerLinks=Array.from({length:6},(_,i)=>({label:text(form,"footer_label_"+i),url:text(form,"footer_url_"+i)})).filter(x=>x.label&&x.url);
  if(footerLinks.some(x=>x.label.length>50||x.url.length>500||!/^https:\/\//i.test(x.url)))throw new Error("روابط التذييل يجب أن تكون روابط HTTPS صحيحة، وعناوينها لا تتجاوز 50 حرفًا.");
  content.footer_links=footerLinks;
  const {error}=await db.from("homepage_settings").upsert({id:true,content:content as any,updated_at:new Date().toISOString()},{onConflict:"id"});
  if(error)throw new Error("تعذّر حفظ إعدادات الصفحة الرئيسية: "+error.message);
 }catch(error){failure=safeMessage(error);}
 if(failure)redirect("/admin/homepage?error="+encodeURIComponent(failure));
 revalidatePath("/");revalidatePath("/admin/homepage");
 redirect("/admin/homepage?saved=1");
}
