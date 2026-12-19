"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {requireRootAdmin} from "@/lib/admin-access";
const fields=["hero_eyebrow","hero_title","hero_description","about_title","about_description","features_eyebrow","features_title","features_description","journey_eyebrow","journey_title","cta_title","cta_description"] as const;
function text(form:FormData,key:string){return String(form.get(key)||"").trim();}
function qatarDate(value:string,label:string){const date=new Date(value+"+03:00");if(Number.isNaN(date.getTime()))throw new Error("تاريخ "+label+" غير صالح.");return date.toISOString();}
function safeMessage(error:unknown){return error instanceof Error?error.message:"حدث خطأ غير متوقع أثناء الحفظ.";}
export async function saveHomepageContent(form:FormData){
 const {db}=await requireRootAdmin();let failure="";
 try{
  const {data:existing,error:readError}=await db.from("homepage_settings").select("content").eq("id",true).maybeSingle();
  if(readError)throw new Error("تعذّر قراءة الإعدادات الحالية: "+readError.message);
  const content={...(existing?.content||{})} as Record<string,unknown>;
  for(const key of fields){const value=text(form,key);if(!value||value.length>1200)throw new Error("يرجى ملء جميع الحقول بنص لا يتجاوز 1200 حرف.");content[key]=value;}
  const orderRaw=text(form,"section_order").split(",").map(x=>x.trim()).filter(Boolean);
  const allowed=["courses","calendar","reviews","about","features","journey","cta"];
  if(orderRaw.length!==allowed.length||new Set(orderRaw).size!==allowed.length||orderRaw.some(x=>!allowed.includes(x)))throw new Error("ترتيب الأقسام غير صحيح. أعد ترتيب الأقسام ثم حاول الحفظ.");
  content.section_order=orderRaw;
  content.visible_sections=allowed.filter(key=>form.get("show_"+key)==="on");
  const pillars=Array.from({length:8},(_,i)=>({title:text(form,"pillar_title_"+i),text:text(form,"pillar_text_"+i)}));
  const stages=Array.from({length:4},(_,i)=>({title:text(form,"stage_title_"+i),text:text(form,"stage_text_"+i)}));
  if(pillars.some(x=>!x.title||!x.text)||stages.some(x=>!x.title||!x.text))throw new Error("أكمل عناوين وأوصاف بطاقات المزايا وخطوات الرحلة.");
  content.pillars=pillars;content.stages=stages;
  const selected=Array.from(new Set(form.getAll("featured_course_ids").map(String).filter(Boolean)));
  if(selected.length){const {data:valid,error}=await db.from("courses").select("id").in("id",selected).eq("published",true);if(error)throw new Error("تعذّر التحقق من الدورات المختارة: "+error.message);if((valid||[]).length!==selected.length)throw new Error("توجد دورة مختارة غير منشورة أو لم تعد متاحة.");}
  content.featured_course_ids=selected;
  const {error}=await db.from("homepage_settings").upsert({id:true,content:content as any,updated_at:new Date().toISOString()},{onConflict:"id"});
  if(error)throw new Error("تعذّر حفظ إعدادات الصفحة الرئيسية: "+error.message);
 }catch(error){failure=safeMessage(error);}
 if(failure)redirect("/admin/homepage?error="+encodeURIComponent(failure));
 revalidatePath("/");revalidatePath("/admin/homepage");
 redirect("/admin/homepage?saved=1");
}
export async function addHomepageCalendarItem(form:FormData){
 const {db,user}=await requireRootAdmin();let failure="";
 try{
  const title=text(form,"title"),description=text(form,"description"),item_type=text(form,"item_type")||"general";
  if(!title)throw new Error("عنوان الموعد مطلوب.");
  const allowed=["general","course_open","course_close","initiative_open","initiative_close"];
  if(!allowed.includes(item_type))throw new Error("نوع الموعد غير صالح.");
  const starts_at=qatarDate(text(form,"starts_at"),"البداية"),endsRaw=text(form,"ends_at"),ends_at=endsRaw?qatarDate(endsRaw,"النهاية"):null;
  if(ends_at&&new Date(ends_at)<new Date(starts_at))throw new Error("نهاية الموعد يجب أن تكون بعد بدايته.");
  const course_id=text(form,"course_id")||null,initiative_id=text(form,"initiative_id")||null;
  if(course_id){const {data,error}=await db.from("courses").select("id").eq("id",course_id).maybeSingle();if(error||!data)throw new Error("الدورة المرتبطة غير موجودة.");}
  if(initiative_id){const {data,error}=await db.from("initiatives").select("id").eq("id",initiative_id).maybeSingle();if(error||!data)throw new Error("المبادرة المرتبطة غير موجودة.");}
  const {error}=await db.from("homepage_calendar_items").insert({title,description:description||null,item_type,starts_at,ends_at,course_id,initiative_id,is_visible:form.get("is_visible")==="on",created_by:user.id});
  if(error)throw new Error("تعذّر إضافة الموعد: "+error.message);
 }catch(error){failure=safeMessage(error);}
 if(failure)redirect("/admin/homepage?error="+encodeURIComponent(failure));
 revalidatePath("/");revalidatePath("/admin/homepage");revalidatePath("/calendar");
 redirect("/admin/homepage?saved=1");
}
export async function deleteHomepageCalendarItem(id:string){
 const {db}=await requireRootAdmin();const {error}=await db.from("homepage_calendar_items").delete().eq("id",id);
 if(error)redirect("/admin/homepage?error="+encodeURIComponent("تعذّر حذف الموعد: "+error.message));
 revalidatePath("/");revalidatePath("/admin/homepage");revalidatePath("/calendar");
 redirect("/admin/homepage?saved=1");
}
export async function uploadHomepageCourseCover(courseId:string,form:FormData){
 const {db}=await requireRootAdmin();let failure="";
 try{
  const file=form.get("cover_file");
  if(!(file instanceof File)||file.size===0)throw new Error("اختر صورة للدورة أولًا.");
  if(file.size>5*1024*1024)throw new Error("حجم الصورة يجب ألا يتجاوز 5 ميجابايت.");
  const allowed:Record<string,string>={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/avif":"avif"};
  const ext=allowed[file.type];if(!ext)throw new Error("الصيغ المدعومة: JPG وPNG وWebP وAVIF.");
  const path=courseId+"/"+crypto.randomUUID()+"."+ext;
  const {error:uploadError}=await db.storage.from("homepage-course-covers").upload(path,file,{contentType:file.type,upsert:false});
  if(uploadError)throw new Error("تعذّر رفع الصورة: "+uploadError.message);
  const {data:{publicUrl}}=db.storage.from("homepage-course-covers").getPublicUrl(path);
  const {error:updateError}=await db.from("courses").update({cover_url:publicUrl,updated_at:new Date().toISOString()}).eq("id",courseId);
  if(updateError){await db.storage.from("homepage-course-covers").remove([path]);throw new Error("تم رفع الصورة لكن تعذّر ربطها بالدورة: "+updateError.message);}
 }catch(error){failure=safeMessage(error);}
 if(failure)redirect("/admin/homepage?error="+encodeURIComponent(failure));
 revalidatePath("/");revalidatePath("/courses");revalidatePath("/admin/homepage");
 redirect("/admin/homepage?upload=1");
}
