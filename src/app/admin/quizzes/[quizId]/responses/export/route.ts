import {NextResponse} from "next/server";
import {requireStaffPermission} from "@/lib/admin-access";
export async function GET(_request:Request,{params}:{params:Promise<{quizId:string}>}){
 const {quizId}=await params;const {db}=await requireStaffPermission("manage_courses");
 const [{data:quiz},{data:attempts,error}]=await Promise.all([
  db.from("quizzes").select("title").eq("id",quizId).maybeSingle(),
  db.from("quiz_attempts").select("id,student_id,score,passed,answers,submitted_at").eq("quiz_id",quizId).order("submitted_at",{ascending:false})
 ]);
 if(!quiz)return NextResponse.json({error:"Quiz not found"},{status:404});
 if(error)return NextResponse.json({error:error.message},{status:500});
 const quote=(v:unknown)=>'"'+String(v??"").replace(/"/g,'""')+'"';
 const rows=[["معرّف الاستجابة","معرّف الطالب","الدرجة","اجتاز","تاريخ الإرسال","الإجابات"],...(attempts||[]).map((a:any)=>[a.id,a.student_id,a.score,a.passed?"نعم":"لا",a.submitted_at,JSON.stringify(a.answers)])];
 const csv="\uFEFF"+rows.map(row=>row.map(quote).join(",")).join("\r\n");
 return new NextResponse(csv,{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":'attachment; filename="quiz-responses.csv"'}});
}
