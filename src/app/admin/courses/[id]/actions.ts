"use server";
import {revalidatePath} from "next/cache";
import {requireStaffPermission} from "@/lib/admin-access";

async function admin(){return (await requireStaffPermission("manage_courses")).db;}
const MAX_FILE_SIZE=50*1024*1024;
const MIME:Record<string,string[]>={video:["video/mp4","video/webm","video/quicktime"],audio:["audio/mpeg","audio/mp4","audio/aac","audio/ogg","audio/wav"],pdf:["application/pdf"],transcript:["application/pdf","text/plain","application/vnd.openxmlformats-officedocument.wordprocessingml.document"]};
function formText(form:FormData,key:string){return String(form.get(key)||"").trim();}
function releaseDate(form:FormData){const value=formText(form,"release_at");if(!value)return null;const offset=Number(form.get("timezone_offset")||0);if(!Number.isFinite(offset)||Math.abs(offset)>840)throw new Error("منطقة زمنية غير صالحة");const date=new Date(new Date(value).getTime()-offset*60000);if(Number.isNaN(date.getTime()))throw new Error("موعد فتح الدرس غير صالح");return date.toISOString();}
async function uploadFile(db:any,courseId:string,moduleId:string,kind:"video"|"audio"|"pdf"|"transcript",value:FormDataEntryValue|null){
 if(!(value instanceof File)||value.size===0)return null;
 if(value.size>MAX_FILE_SIZE)throw new Error("الحد الأقصى لحجم الملف 50 ميجابايت");
 if(!MIME[kind].includes(value.type))throw new Error(kind==="pdf"?"يُسمح بملفات PDF فقط":"صيغة الملف غير مدعومة لهذا النوع");
 const safeName=value.name.replace(/[^a-zA-Z0-9._-]/g,"_").slice(-100)||kind;
 const path=`${courseId}/${moduleId}/${crypto.randomUUID()}-${safeName}`;
 const {error}=await db.storage.from("course-media").upload(path,value,{contentType:value.type,upsert:false});
 if(error)throw new Error("تعذّر رفع الملف: "+error.message);
 return path;
}
function validateUrl(value:string,label:string){if(value&&!/^https?:\/\//i.test(value))throw new Error(`رابط ${label} يجب أن يبدأ بـ https:// أو http://`);}
function parseQuickQuestions(raw:string){
 if(!raw)return [];
 const rows=raw.split(/\\r?\\n/).map(x=>x.trim()).filter(Boolean);
 if(rows.length>20)throw new Error("الحد الأقصى 20 سؤالًا تفاعليًا لكل محاضرة.");
 return rows.map((row,index)=>{
  const parts=row.split("|").map(x=>x.trim());
  if(parts.length<5)throw new Error(`السؤال ${index+1}: اكتب السؤال وخيارين على الأقل ورقم الإجابة الصحيحة والتفسير.`);
  const question=parts[0],explanation=parts[parts.length-1],correctIndex=Number(parts[parts.length-2])-1,options=parts.slice(1,-2);
  if(!question||options.length<2||options.some(x=>!x)||!Number.isInteger(correctIndex)||correctIndex<0||correctIndex>=options.length)throw new Error(`راجع بيانات السؤال التفاعلي رقم ${index+1}.`);
  return {question,options,correctIndex,explanation};
 });
}

export async function addModule(courseId:string,form:FormData){
 const db=await admin();const title=formText(form,"title");if(!title)throw new Error("اسم الوحدة مطلوب");
 const {data:rows}=await db.from("course_modules").select("sort_order").eq("course_id",courseId).order("sort_order",{ascending:false}).limit(1);
 const {error}=await db.from("course_modules").insert({course_id:courseId,title,sort_order:(rows?.[0]?.sort_order??0)+1});
 if(error)throw new Error(error.message);revalidatePath("/admin/courses/"+courseId);
}

export async function addCourseLesson(courseId:string,form:FormData){
 const db=await admin();const title=formText(form,"title");if(!title)throw new Error("عنوان الدرس مطلوب");
 let moduleId=formText(form,"module_id")||null;
 if(moduleId){const {data:module}=await db.from("course_modules").select("id").eq("id",moduleId).eq("course_id",courseId).maybeSingle();if(!module)throw new Error("الوحدة المختارة لا تتبع هذه الدورة");}
 const videoUrl=formText(form,"video_url"),audioUrl=formText(form,"audio_url"),pdfUrl=formText(form,"pdf_url");
 validateUrl(videoUrl,"الفيديو");validateUrl(audioUrl,"الصوت");validateUrl(pdfUrl,"ملف PDF");
 const [videoPath,audioPath,pdfPath,transcriptPath]=await Promise.all([uploadFile(db,courseId,moduleId||"direct","video",form.get("video_file")),uploadFile(db,courseId,moduleId||"direct","audio",form.get("audio_file")),uploadFile(db,courseId,moduleId||"direct","pdf",form.get("pdf_file")),uploadFile(db,courseId,moduleId||"direct","transcript",form.get("transcript_file"))]);
 let sortQuery=db.from("lessons").select("sort_order").eq("course_id",courseId);sortQuery=moduleId?sortQuery.eq("module_id",moduleId):sortQuery.is("module_id",null);const {data:rows}=await sortQuery.order("sort_order",{ascending:false}).limit(1);
 const release_at=releaseDate(form);
 const {error}=await db.from("lessons").insert({course_id:courseId,module_id:moduleId,title,description:formText(form,"description")||null,content:formText(form,"content"),video_url:videoUrl||null,audio_url:audioUrl||null,pdf_url:pdfUrl||null,video_path:videoPath,audio_path:audioPath,pdf_path:pdfPath,transcript_path:transcriptPath,transcript_name:form.get("transcript_file") instanceof File?(form.get("transcript_file") as File).name:null,summary:formText(form,"summary")||null,mind_map:formText(form,"mind_map")||null,quick_questions:parseQuickQuestions(formText(form,"quick_questions")),release_at,is_preview:form.get("is_preview")==="on",sort_order:(rows?.[0]?.sort_order??0)+1});
 if(error){const paths=[videoPath,audioPath,pdfPath,transcriptPath].filter(Boolean) as string[];if(paths.length)await db.storage.from("course-media").remove(paths);throw new Error("تعذّر حفظ الدرس: "+error.message);}
 revalidatePath("/admin/courses/"+courseId);revalidatePath("/courses/"+courseId);
}

export async function updateLesson(courseId:string,lessonId:string,form:FormData){
 const db=await admin();const title=formText(form,"title");if(!title)throw new Error("عنوان الدرس مطلوب");
 const {data:old}=await db.from("lessons").select("id,module_id,video_path,audio_path,pdf_path,transcript_path,video_url,audio_url,pdf_url,release_at").eq("id",lessonId).eq("course_id",courseId).maybeSingle();if(!old)throw new Error("الدرس غير موجود");
 const moduleId=formText(form,"module_id")||null;if(moduleId){const {data:module}=await db.from("course_modules").select("id").eq("id",moduleId).eq("course_id",courseId).maybeSingle();if(!module)throw new Error("الوحدة المختارة لا تتبع هذه الدورة");}
 const videoUrl=formText(form,"video_url"),audioUrl=formText(form,"audio_url"),pdfUrl=formText(form,"pdf_url");validateUrl(videoUrl,"الفيديو");validateUrl(audioUrl,"الصوت");validateUrl(pdfUrl,"ملف PDF");
 const [newVideo,newAudio,newPdf,newTranscript]=await Promise.all([uploadFile(db,courseId,moduleId||"direct","video",form.get("video_file")),uploadFile(db,courseId,moduleId||"direct","audio",form.get("audio_file")),uploadFile(db,courseId,moduleId||"direct","pdf",form.get("pdf_file")),uploadFile(db,courseId,moduleId||"direct","transcript",form.get("transcript_file"))]);
 const releaseValue=formText(form,"release_at");
 const update:any={title,module_id:moduleId,description:formText(form,"description")||null,content:formText(form,"content"),summary:formText(form,"summary")||null,mind_map:formText(form,"mind_map")||null,quick_questions:parseQuickQuestions(formText(form,"quick_questions")),is_preview:form.get("is_preview")==="on"};if(newTranscript){update.transcript_path=newTranscript;update.transcript_name=(form.get("transcript_file") as File).name;}
 if(form.get("clear_release_at")==="on")update.release_at=null;else if(releaseValue)update.release_at=releaseDate(form);
 for(const [kind,url,path] of [["video",videoUrl,"video_path"],["audio",audioUrl,"audio_path"],["pdf",pdfUrl,"pdf_path"]] as const){const uploaded=kind==="video"?newVideo:kind==="audio"?newAudio:newPdf;if(uploaded){update[path]=uploaded;update[kind+"_url"]=null;}else if(url){update[kind+"_url"]=url;update[path]=null;}}
 const {error}=await db.from("lessons").update(update).eq("id",lessonId).eq("course_id",courseId);
 if(error){const paths=[newVideo,newAudio,newPdf,newTranscript].filter(Boolean) as string[];if(paths.length)await db.storage.from("course-media").remove(paths);throw new Error("تعذّر تعديل الدرس: "+error.message);}
 const oldPaths=[newVideo&&old.video_path,newAudio&&old.audio_path,newPdf&&old.pdf_path,newTranscript&&old.transcript_path].filter(Boolean) as string[];if(oldPaths.length)await db.storage.from("course-media").remove(oldPaths);
 revalidatePath("/admin/courses/"+courseId);revalidatePath("/courses/"+courseId);revalidatePath("/learn/"+lessonId);
}

export async function deleteLesson(courseId:string,lessonId:string){
 const db=await admin();const {data:old}=await db.from("lessons").select("video_path,audio_path,pdf_path,transcript_path").eq("id",lessonId).eq("course_id",courseId).maybeSingle();if(!old)throw new Error("الدرس غير موجود");
 const {error}=await db.from("lessons").delete().eq("id",lessonId).eq("course_id",courseId);if(error)throw new Error("تعذّر حذف الدرس: "+error.message);
 const paths=[old.video_path,old.audio_path,old.pdf_path,old.transcript_path].filter(Boolean) as string[];if(paths.length)await db.storage.from("course-media").remove(paths);
 revalidatePath("/admin/courses/"+courseId);revalidatePath("/courses/"+courseId);
}

export async function addLesson(courseId:string,moduleId:string,form:FormData){
 const db=await admin();const title=formText(form,"title"),content=formText(form,"content");if(!title)throw new Error("عنوان الدرس مطلوب");
 const {data:rows}=await db.from("lessons").select("sort_order").eq("module_id",moduleId).order("sort_order",{ascending:false}).limit(1);
 const {error}=await db.from("lessons").insert({course_id:courseId,module_id:moduleId,title,content,video_url:formText(form,"video_url")||null,file_url:formText(form,"file_url")||null,is_preview:form.get("is_preview")==="on",sort_order:(rows?.[0]?.sort_order??0)+1});
 if(error)throw new Error(error.message);revalidatePath("/admin/courses/"+courseId);revalidatePath("/courses/"+courseId);
}
export async function addLessonResource(courseId:string,lessonId:string,form:FormData){
 const db=await admin();const title=formText(form,"title"),url=formText(form,"url"),provider=formText(form,"provider")||"website";if(!title||!/^https?:\/\//i.test(url))throw new Error("أدخل عنوانًا ورابطًا صحيحًا يبدأ بـ https://");
 const {data:rows}=await db.from("lesson_resources").select("sort_order").eq("lesson_id",lessonId).order("sort_order",{ascending:false}).limit(1);
 const {error}=await db.from("lesson_resources").insert({lesson_id:lessonId,title,url,provider,sort_order:(rows?.[0]?.sort_order??0)+1});
 if(error)throw new Error(error.message);revalidatePath("/admin/courses/"+courseId);revalidatePath("/learn/"+lessonId);
}


export async function moveLesson(courseId:string,lessonId:string,form:FormData){
 const db=await admin();
 const direction=formText(form,"direction");
 if(direction!=="up"&&direction!=="down")throw new Error("اتجاه الترتيب غير صالح");
 const {data:current}=await db.from("lessons").select("id,module_id,sort_order,created_at").eq("id",lessonId).eq("course_id",courseId).maybeSingle();
 if(!current)throw new Error("الدرس غير موجود");
 let moveQuery=db.from("lessons").select("id,sort_order,created_at").eq("course_id",courseId);moveQuery=current.module_id?moveQuery.eq("module_id",current.module_id):moveQuery.is("module_id",null);const {data:rows,error:rowsError}=await moveQuery.order("sort_order",{ascending:true}).order("created_at",{ascending:true});
 if(rowsError)throw new Error("تعذّر تحميل ترتيب الدروس");
 const index=(rows||[]).findIndex((row:any)=>row.id===lessonId);
 const targetIndex=index+(direction==="up"?-1:1);
 if(index<0||targetIndex<0||targetIndex>=(rows||[]).length)return;
 const target=(rows||[])[targetIndex];
 const temporary=Math.max(0,...(rows||[]).map((row:any)=>Number(row.sort_order)||0))+1;
 const first=await db.from("lessons").update({sort_order:temporary}).eq("id",current.id).eq("course_id",courseId);
 if(first.error)throw new Error("تعذّر تحديث ترتيب الدرس");
 const second=await db.from("lessons").update({sort_order:current.sort_order}).eq("id",target.id).eq("course_id",courseId);
 if(second.error){await db.from("lessons").update({sort_order:current.sort_order}).eq("id",current.id).eq("course_id",courseId);throw new Error("تعذّر نقل الدرس؛ أُعيد الترتيب السابق");}
 const third=await db.from("lessons").update({sort_order:target.sort_order}).eq("id",current.id).eq("course_id",courseId);
 if(third.error)throw new Error("تم حفظ جزء من الترتيب؛ أعد المحاولة");
 revalidatePath("/admin/courses/"+courseId);
 revalidatePath("/courses/"+courseId);
}


// Form-state adapter: surface save failures in the editor instead of leaving the
// administrator with a silent/unclear submission.
export async function updateLessonFormAction(courseId:string,lessonId:string,previousState:{message:string;ok:boolean},form:FormData){
 try{
  await updateLesson(courseId,lessonId,form);
  return {ok:true,message:"تم حفظ تعديلات المحاضرة بنجاح."};
 }catch(error){
  return {ok:false,message:error instanceof Error?error.message:"تعذّر حفظ التعديلات. حاول مرة أخرى."};
 }
}

export async function addCourseLessonFormAction(courseId:string,previousState:{message:string;ok:boolean},form:FormData){
 try{
  await addCourseLesson(courseId,form);
  return {ok:true,message:"تمت إضافة الدرس بنجاح."};
 }catch(error){
  return {ok:false,message:error instanceof Error?error.message:"تعذّرت إضافة الدرس. حاول مرة أخرى."};
 }
}

export async function updateCourseSchedule(courseId:string,form:FormData){
 const db=await admin();
 const parse=(key:string)=>{const value=formText(form,key);if(!value)return null;const offset=Number(form.get("timezone_offset")||0);if(!Number.isFinite(offset)||Math.abs(offset)>840)throw new Error("منطقة زمنية غير صالحة");const date=new Date(new Date(value).getTime()-offset*60000);if(Number.isNaN(date.getTime()))throw new Error("موعد الدورة غير صالح");return date.toISOString();};
 const starts_at=parse("starts_at"),ends_at=parse("ends_at"),registration_closes_at=parse("registration_closes_at"),calendar_visible=form.get("calendar_visible")==="on";
 if(starts_at&&ends_at&&new Date(ends_at)<=new Date(starts_at))throw new Error("موعد إغلاق الدورة يجب أن يكون بعد موعد فتحها");
 if(starts_at&&registration_closes_at&&new Date(registration_closes_at)>new Date(starts_at))throw new Error("موعد إغلاق التسجيل يجب ألا يتجاوز موعد بداية الدورة.");
 const {data:course,error:readError}=await db.from("courses").select("title,description,published").eq("id",courseId).maybeSingle();if(readError||!course)throw new Error("تعذّر تحميل بيانات الدورة.");
 const {error}=await db.from("courses").update({starts_at,ends_at,registration_closes_at,calendar_visible}).eq("id",courseId);if(error)throw new Error("تعذّر حفظ مواعيد الدورة: "+error.message);
 const {data:{user}}=await db.auth.getUser();if(!user)throw new Error("يجب تسجيل الدخول.");
 for(const [type,date] of [["start",starts_at],["end",ends_at]] as const){if(!date){const {error:removeError}=await db.from("events").delete().eq("course_id",courseId).eq("course_event_type",type);if(removeError)throw new Error("تعذّر تحديث تقويم الدورة: "+removeError.message);continue;}const {error:eventError}=await db.from("events").upsert({course_id:courseId,course_event_type:type,title:(type==="start"?"بداية الدورة: ":"ختام الدورة: ")+course.title,description:course.description||"موعد مرتبط بدورة من دورات مِداد.",starts_at:date,ends_at:null,visibility:course.published&&calendar_visible?"public":"private",created_by:user.id},{onConflict:"course_id,course_event_type"});if(eventError)throw new Error("تعذّر ربط الموعد بتقويم الدورة: "+eventError.message);}
 const {error:removeClose}=await db.from("events").delete().eq("course_id",courseId).is("course_event_type",null).like("title","إغلاق التسجيل: %");if(removeClose)throw new Error("تعذّر تحديث موعد إغلاق التسجيل.");
 if(registration_closes_at){const {error:closeError}=await db.from("events").insert({course_id:courseId,course_event_type:null,title:"إغلاق التسجيل: "+course.title,description:"آخر موعد للتسجيل في هذه الدورة.",starts_at:registration_closes_at,ends_at:null,visibility:course.published&&calendar_visible?"public":"private",created_by:user.id});if(closeError)throw new Error("تعذّر إضافة موعد إغلاق التسجيل إلى التقويم: "+closeError.message);}
 revalidatePath("/admin/courses/"+courseId);revalidatePath("/courses/"+courseId);revalidatePath("/courses");revalidatePath("/");revalidatePath("/calendar");revalidatePath("/dashboard");
}

export async function updateCourseDetails(courseId:string,form:FormData){
 const db=await admin();const title=formText(form,"title");if(!title)throw new Error("عنوان الدورة مطلوب");
 const update:any={title,description:formText(form,"description")||null,category:formText(form,"category")||null,level:formText(form,"level")||null,duration_label:formText(form,"duration_label")||null,program_type:formText(form,"program_type")||"course",featured:form.get("featured")==="on",visibility:String(form.get("visibility")||"public"),show_coming_soon:form.get("show_coming_soon")==="on",enrollment_open:form.get("enrollment_open")==="on"};
 const file=form.get("cover_file");let uploadedPath:string|null=null;
 if(file instanceof File&&file.size){if(file.size>5*1024*1024)throw new Error("حجم صورة الغلاف يجب ألا يتجاوز 5 ميجابايت.");const allowed:Record<string,string>={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/avif":"avif"};const ext=allowed[file.type];if(!ext)throw new Error("صيغة صورة الغلاف غير مدعومة.");uploadedPath="courses/"+courseId+"/"+crypto.randomUUID()+"."+ext;const {error}=await db.storage.from("homepage-course-covers").upload(uploadedPath,file,{contentType:file.type,upsert:false});if(error)throw new Error("تعذّر رفع غلاف الدورة: "+error.message);update.cover_url=db.storage.from("homepage-course-covers").getPublicUrl(uploadedPath).data.publicUrl;}
 const {error}=await db.from("courses").update(update).eq("id",courseId);if(error){if(uploadedPath)await db.storage.from("homepage-course-covers").remove([uploadedPath]);throw new Error("تعذّر حفظ بيانات الدورة: "+error.message);}
 revalidatePath("/admin/courses/"+courseId);revalidatePath("/courses/"+courseId);revalidatePath("/courses");revalidatePath("/");
}
