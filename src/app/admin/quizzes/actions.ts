"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {requireStaffPermission} from "@/lib/admin-access";
async function admin(){return (await requireStaffPermission("manage_courses")).db;}
const text=(f:FormData,k:string)=>String(f.get(k)||"").trim();
function parseQuestionAnswer(raw:string,type:string,options:string[]):any{
 if(type==="paragraph")return null;
 let value:any;
 try{value=JSON.parse(raw);}catch{value=raw;}
 if(type==="checkboxes"||type==="short_answer"){
  const values=Array.isArray(value)?value.map((x:any)=>String(x).trim()).filter(Boolean):String(value??"").split("\n").map(x=>x.trim()).filter(Boolean);
  if(!values.length)throw new Error("حدد الإجابات الصحيحة أو المقبولة.");
  if(type==="checkboxes"&&values.some((x:string)=>!options.includes(x)))throw new Error("كل إجابة صحيحة يجب أن تكون ضمن الخيارات.");
  return values;
 }
 const answer=Array.isArray(value)?String(value[0]??"").trim():String(value??"").trim();
 if(!answer)throw new Error("حدد الإجابة الصحيحة.");
 if(["multiple_choice","dropdown","linear_scale"].includes(type)&&!options.includes(answer))throw new Error("الإجابة الصحيحة يجب أن تطابق أحد الخيارات.");
 return answer;
}

export async function createQuiz(form:FormData){
 const db=await admin(),courseId=text(form,"course_id"),title=text(form,"title"),pass=Number(form.get("pass_percentage")||70);
 if(!courseId||!title||!Number.isFinite(pass)||pass<1||pass>100)throw new Error("اختر الدورة واكتب عنوان الاختبار ونسبة نجاح صحيحة.");
 const {data:course}=await db.from("courses").select("id").eq("id",courseId).maybeSingle();if(!course)throw new Error("الدورة المختارة غير موجودة.");
 const {data,error}=await db.from("quizzes").insert({course_id:courseId,title,pass_percentage:pass,published:false}).select("id").single();
 if(error||!data)throw new Error(error?.message||"تعذر إنشاء الاختبار.");redirect("/admin/quizzes/"+data.id);
}
export async function updateQuizSettings(quizId:string,form:FormData){
 const db=await admin();const title=text(form,"title"),description=text(form,"description"),instructions=text(form,"instructions"),pass=Number(form.get("pass_percentage")||70),limit=Number(form.get("time_limit_minutes")||0),attempts=Number(form.get("max_attempts")||0);
 if(!title||pass<1||pass>100||limit<0||attempts<0)throw new Error("راجع عنوان الاختبار والدرجات والوقت وعدد المحاولات.");
 const toIso=(value:string)=>value?new Date(value).toISOString():null;
 const {error}=await db.from("quizzes").update({title,description:description||null,instructions:instructions||null,pass_percentage:pass,time_limit_minutes:limit||null,max_attempts:attempts||null,shuffle_questions:form.get("shuffle_questions")==="on",shuffle_options:form.get("shuffle_options")==="on",show_correct_answers:form.get("show_correct_answers")==="on",confirmation_message:text(form,"confirmation_message")||null,available_from:toIso(text(form,"available_from")),available_until:toIso(text(form,"available_until"))}).eq("id",quizId);
 if(error)throw new Error(error.message);revalidatePath("/admin/quizzes/"+quizId);revalidatePath("/quizzes/"+quizId);
}
export async function setQuizPublished(quizId:string,published:boolean){
 const db=await admin();if(published){const {count}=await db.from("quiz_questions").select("id",{count:"exact",head:true}).eq("quiz_id",quizId);if(!count)throw new Error("أضف سؤالًا واحدًا على الأقل قبل نشر الاختبار.");}
 const {error}=await db.from("quizzes").update({published}).eq("id",quizId);if(error)throw new Error(error.message);revalidatePath("/admin/quizzes");revalidatePath("/admin/quizzes/"+quizId);revalidatePath("/courses");
}
export async function addQuizQuestion(quizId:string,form:FormData){
 const db=await admin(),question=text(form,"question"),type=text(form,"question_type")||"multiple_choice",points=Number(form.get("points")||1);
 const valid=["multiple_choice","checkboxes","dropdown","short_answer","paragraph","linear_scale","date","time"];
 if(!question||!valid.includes(type)||!Number.isFinite(points)||points<0)throw new Error("راجع نص السؤال ونوعه ودرجته.");
 const optionLines=text(form,"options").split("\n").map(x=>x.trim()).filter(Boolean);
 if(["multiple_choice","checkboxes","dropdown","linear_scale"].includes(type)&&optionLines.length<2)throw new Error("أدخل خيارين على الأقل لهذا السؤال.");
 const rawAnswer=text(form,"answer_key"),imageUrl=text(form,"image_url");
 if(imageUrl&&!(imageUrl.startsWith("https://")||imageUrl.startsWith("http://")) )throw new Error("رابط صورة السؤال غير صالح.");
 if(type==="checkboxes"||type==="short_answer")answer=rawAnswer.split("\n").map(x=>x.trim()).filter(Boolean);
 else if(type!=="paragraph")answer=rawAnswer;
 if(type!=="paragraph"&&(!answer||(Array.isArray(answer)&&!answer.length)))throw new Error("أدخل الإجابة الصحيحة أو الإجابات المقبولة.");
 const {data:rows}=await db.from("quiz_questions").select("sort_order").eq("quiz_id",quizId).order("sort_order",{ascending:false}).limit(1);
 const {error}=await db.from("quiz_questions").insert({quiz_id:quizId,question,question_type:type,options:optionLines,correct_option:null,answer_key:answer,required:form.get("required")==="on",points,description:text(form,"description")||null,image_url:imageUrl||null,sort_order:(rows?.[0]?.sort_order??0)+1});
 if(error)throw new Error(error.message);revalidatePath("/admin/quizzes/"+quizId);revalidatePath("/quizzes");
}

export async function updateQuizQuestion(quizId:string,questionId:string,form:FormData){
 const db=await admin(),question=text(form,"question"),type=text(form,"question_type")||"multiple_choice",points=Number(form.get("points")||1),rawAnswer=text(form,"answer_key"),imageUrl=text(form,"image_url");
 const valid=["multiple_choice","checkboxes","dropdown","short_answer","paragraph","linear_scale","date","time"];
 const options=text(form,"options").split("\n").map(x=>x.trim()).filter(Boolean);
 if(!question||!valid.includes(type)||!Number.isFinite(points)||points<0)throw new Error("راجع نص السؤال ونوعه ودرجته.");
 if(["multiple_choice","checkboxes","dropdown","linear_scale"].includes(type)&&options.length<2)throw new Error("أدخل خيارين على الأقل لهذا السؤال.");
 if(imageUrl&&!(imageUrl.startsWith("https://")||imageUrl.startsWith("http://")))throw new Error("رابط صورة السؤال غير صالح.");
 let answer:any=null;
 if(type==="checkboxes"||type==="short_answer")answer=rawAnswer.split("\n").map(x=>x.trim()).filter(Boolean);
 else if(type!=="paragraph")answer=rawAnswer;
 if(type!=="paragraph"&&(!answer||(Array.isArray(answer)&&!answer.length)))throw new Error("أدخل الإجابة الصحيحة أو الإجابات المقبولة.");
 const {error}=await db.from("quiz_questions").update({question,question_type:type,options,correct_option:null,answer_key:answer===null?null:JSON.stringify(answer),required:form.get("required")==="on",points,description:text(form,"description")||null,image_url:imageUrl||null}).eq("id",questionId).eq("quiz_id",quizId);
 if(error)throw new Error(error.message);revalidatePath("/admin/quizzes/"+quizId);revalidatePath("/quizzes/"+quizId);
}

export async function deleteQuizQuestion(quizId:string,questionId:string){
 const db=await admin();const {error}=await db.from("quiz_questions").delete().eq("id",questionId).eq("quiz_id",quizId);if(error)throw new Error(error.message);revalidatePath("/admin/quizzes/"+quizId);
}

export async function deleteQuiz(quizId:string){
 const db=await admin();
 const {error:attemptError}=await db.from("quiz_attempts").delete().eq("quiz_id",quizId);
 if(attemptError)throw new Error("تعذر حذف محاولات الاختبار: "+attemptError.message);
 const {error:questionError}=await db.from("quiz_questions").delete().eq("quiz_id",quizId);
 if(questionError)throw new Error("تعذر حذف أسئلة الاختبار: "+questionError.message);
 const {error}=await db.from("quizzes").delete().eq("id",quizId);
 if(error)throw new Error(error.message);
 revalidatePath("/admin/quizzes");revalidatePath("/dashboard/quizzes");revalidatePath("/courses");
 redirect("/admin/quizzes");
}
