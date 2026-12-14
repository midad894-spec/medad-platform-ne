import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
import {userCanAccess} from "@/lib/admin-access";

function safeCell(value:unknown){
 let text=value===null||value===undefined?"":String(value);
 if(/^[=+\-@\t\r]/.test(text))text="'"+text;
 return '"'+text.replace(/"/g,'""')+'"';
}
function toCsv(headers:string[],rows:unknown[][]){
 return "\uFEFF"+[headers,...rows].map(row=>row.map(safeCell).join(",")).join("\r\n");
}
async function collect(makeQuery:()=>any){
 const all:any[]=[];
 for(let from=0;;from+=500){
  const {data,error}=await makeQuery().range(from,from+499);
  if(error)throw error;
  all.push(...(data||[]));
  if(!data||data.length<500)break;
 }
 return all;
}
export async function GET(request:Request){
 const db=await createClient();
 const {data:{user}}=await db.auth.getUser();
 if(!user)return NextResponse.json({error:"يلزم تسجيل الدخول."},{status:401});
 if(!await userCanAccess(db,user.id,"view_reports"))return NextResponse.json({error:"غير مصرح."},{status:403});
 const type=new URL(request.url).searchParams.get("type")||"";
 try{
  let headers:string[]=[];
  let rows:unknown[][]=[];
  if(type==="students"){
   const data=await collect(()=>db.from("profiles").select("id,full_name,role,created_at").eq("role","member").order("created_at",{ascending:false}));
   headers=["معرّف الحساب","الاسم","الدور","تاريخ الإنشاء"];
   rows=data.map((x:any)=>[x.id,x.full_name,x.role,x.created_at]);
  }else if(type==="enrollments"){
   const data=await collect(()=>db.from("enrollments").select("id,user_id,student_id,course_id,status,created_at").order("created_at",{ascending:false}));
   headers=["معرّف التسجيل","معرّف المستخدم","معرّف الطالب","معرّف الدورة","الحالة","تاريخ التسجيل"];
   rows=data.map((x:any)=>[x.id,x.user_id,x.student_id,x.course_id,x.status,x.created_at]);
  }else if(type==="certificates"){
   const data=await collect(()=>db.from("certificates").select("certificate_number,user_id,student_id,course_id,initiative_id,issue_type,issued_at,revoked_at").order("issued_at",{ascending:false}));
   headers=["رقم الشهادة","معرّف المستخدم","معرّف الطالب","معرّف الدورة","معرّف المبادرة","نوع الإصدار","تاريخ الإصدار","تاريخ الإلغاء"];
   rows=data.map((x:any)=>[x.certificate_number,x.user_id,x.student_id,x.course_id,x.initiative_id,x.issue_type,x.issued_at,x.revoked_at]);
  }else if(type==="courses"){
   const data=await collect(()=>db.from("courses").select("id,title,category,program_type,level,published,enrollment_open,created_at").order("created_at",{ascending:false}));
   headers=["معرّف الدورة","العنوان","التصنيف","نوع البرنامج","المستوى","منشورة","التسجيل مفتوح","تاريخ الإنشاء"];
   rows=data.map((x:any)=>[x.id,x.title,x.category,x.program_type,x.level,x.published?"نعم":"لا",x.enrollment_open?"نعم":"لا",x.created_at]);
  }else if(type==="initiatives"){
   const data=await collect(()=>db.from("initiatives").select("id,title,status,start_date,end_date,created_at").order("created_at",{ascending:false}));
   headers=["معرّف المبادرة","العنوان","الحالة","البداية","النهاية","تاريخ الإنشاء"];
   rows=data.map((x:any)=>[x.id,x.title,x.status,x.start_date,x.end_date,x.created_at]);
  }else if(type==="tasks"){
   const data=await collect(()=>db.from("tasks").select("id,title,committee_id,assigned_to,due_date,status,priority,created_at,updated_at").order("created_at",{ascending:false}));
   headers=["معرّف المهمة","العنوان","اللجنة","المسؤول","الموعد النهائي","الحالة","الأولوية","تاريخ الإنشاء","آخر تحديث"];
   rows=data.map((x:any)=>[x.id,x.title,x.committee_id,x.assigned_to,x.due_date,x.status,x.priority,x.created_at,x.updated_at]);
  }else if(type==="projects"){
   const data=await collect(()=>db.from("projects").select("id,title,committee_id,owner_id,status,starts_on,ends_on,created_at").order("created_at",{ascending:false}));
   headers=["معرّف المشروع","العنوان","اللجنة","المسؤول","الحالة","البداية","النهاية","تاريخ الإنشاء"];
   rows=data.map((x:any)=>[x.id,x.title,x.committee_id,x.owner_id,x.status,x.starts_on,x.ends_on,x.created_at]);
  }else if(type==="events"){
   const data=await collect(()=>db.from("events").select("id,title,starts_at,ends_at,visibility,committee_id,created_at").order("starts_at",{ascending:false}));
   headers=["معرّف الموعد","العنوان","البداية","النهاية","نطاق الظهور","اللجنة","تاريخ الإنشاء"];
   rows=data.map((x:any)=>[x.id,x.title,x.starts_at,x.ends_at,x.visibility,x.committee_id,x.created_at]);
  }else if(type==="points"){
   const data=await collect(()=>db.from("points_ledger").select("id,user_id,points,reason,reference_type,reference_id,created_at").order("created_at",{ascending:false}));
   headers=["معرّف العملية","معرّف العضو","النقاط","السبب","نوع المرجع","معرّف المرجع","التاريخ"];
   rows=data.map((x:any)=>[x.id,x.user_id,x.points,x.reason,x.reference_type,x.reference_id,x.created_at]);
  }else if(type==="challenges"){
   const data=await collect(()=>db.from("weekly_challenges").select("id,title,starts_on,ends_on,goal_type,goal_value,points,is_published,created_at").order("starts_on",{ascending:false}));
   headers=["معرّف التحدي","العنوان","البداية","النهاية","نوع الهدف","قيمة الهدف","نقاط الإتمام","منشور","تاريخ الإنشاء"];
   rows=data.map((x:any)=>[x.id,x.title,x.starts_on,x.ends_on,x.goal_type,x.goal_value,x.points,x.is_published?"نعم":"لا",x.created_at]);
  }else if(type==="challenge_participations"){
   const data=await collect(()=>db.from("challenge_participations").select("id,challenge_id,user_id,progress,status,joined_at,completed_at").order("joined_at",{ascending:false}));
   headers=["معرّف المشاركة","معرّف التحدي","معرّف العضو","التقدم","الحالة","تاريخ الانضمام","تاريخ الإتمام"];
   rows=data.map((x:any)=>[x.id,x.challenge_id,x.user_id,x.progress,x.status,x.joined_at,x.completed_at]);
  }else if(type==="committee_members"){
   const data=await collect(()=>db.from("committee_members").select("id,committee_id,user_id,member_role,created_at").order("created_at",{ascending:false}));
   headers=["معرّف العضوية","معرّف اللجنة","معرّف العضو","صفة العضوية","تاريخ الانضمام"];
   rows=data.map((x:any)=>[x.id,x.committee_id,x.user_id,x.member_role,x.created_at]);
  }else if(type==="announcements"){
   const data=await collect(()=>db.from("announcements").select("id,title,is_published,created_at").order("created_at",{ascending:false}));
   headers=["معرّف الإعلان","العنوان","منشور","تاريخ الإنشاء"];
   rows=data.map((x:any)=>[x.id,x.title,x.is_published?"نعم":"لا",x.created_at]);
  }else{
   return NextResponse.json({error:"نوع التقرير غير معروف."},{status:400});
  }
  const csv=toCsv(headers,rows);
  return new NextResponse(csv,{status:200,headers:{
   "Content-Type":"text/csv; charset=utf-8",
   "Content-Disposition":'attachment; filename="medad-'+type+'.csv"',
   "Cache-Control":"no-store"
  }});
 }catch{
  return NextResponse.json({error:"تعذر تجهيز التقرير. حاول مرة أخرى."},{status:500});
 }
}
