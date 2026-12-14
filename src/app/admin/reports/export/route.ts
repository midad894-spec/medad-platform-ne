import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";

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
 const {data:profile}=await db.from("profiles").select("role").eq("id",user.id).single();
 if(profile?.role!=="admin")return NextResponse.json({error:"غير مصرح."},{status:403});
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
