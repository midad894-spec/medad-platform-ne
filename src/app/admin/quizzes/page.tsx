import {requireStaffPermission} from "@/lib/admin-access";
import AdminFrame from "@/components/admin-frame";
import QuizManager from "./quiz-manager";
export default async function QuizzesAdmin({searchParams}:{searchParams:Promise<{courseId?:string}>}){
 const params=await searchParams;const selectedCourseId=params.courseId||"";
 const {db}=await requireStaffPermission("manage_courses");
 const [{data:courses},{data:quizzes}]=await Promise.all([
  db.from("courses").select("id,title").order("created_at",{ascending:false}),
  db.from("quizzes").select("id,title,course_id,pass_percentage,published,time_limit_minutes").order("title")
 ]);
 const courseRows=courses||[];
 const rows=(quizzes||[]).map(q=>({...q,courseTitle:courseRows.find(c=>c.id===q.course_id)?.title||"دورة غير معروفة"}));
 return <AdminFrame title="الاختبارات" description="مركز مستقل لإنشاء الاختبارات والبحث عنها وربط كل اختبار بدورته، ثم إدارة محتواه ونشره ومراجعة نتائجه.">
  <QuizManager courses={courseRows} quizzes={rows} selectedCourseId={selectedCourseId}/>
 </AdminFrame>;
}
