import Link from "next/link";
import {notFound} from "next/navigation";
import {requireStaffPermission} from "@/lib/admin-access";
import AdminFrame from "@/components/admin-frame";
import {ArrowRight,ClipboardCheck,MessageCircle,Users} from "lucide-react";
export default async function ActivityResponses({params}:{params:Promise<{id:string}>}){
 const {id}=await params;const {db}=await requireStaffPermission("manage_operations");
 const [{data:activity},{data:rows}]=await Promise.all([
  db.from("activities").select("id,title,activity_kinds(name,interaction_mode)").eq("id",id).maybeSingle(),
  db.from("activity_submissions").select("id,user_id,response,completed,created_at,updated_at").eq("activity_id",id).order("created_at",{ascending:false})
 ]);
 if(!activity)notFound();
 const userIds=[...new Set((rows||[]).map((r:any)=>r.user_id))];
 const {data:profiles}=userIds.length?await db.from("profiles").select("id,full_name").in("id",userIds):{data:[] as any[]};
 const names=new Map((profiles||[]).map((p:any)=>[p.id,p.full_name]));
 return <AdminFrame title="مشاركات النشاط" description={"إجابات وإنجازات المشاركين في: "+activity.title}>
  <Link href="/admin/activities" className="review-back-link"><ArrowRight size={15}/> العودة إلى مساحة الأنشطة</Link>
  <section className="admin-panel mt-4"><div className="admin-panel-heading"><div><span className="section-eyebrow">{(activity as any).activity_kinds?.name||"نشاط"}</span><h2>{activity.title}</h2></div><span className="admin-status published">{rows?.length||0} مشاركة</span></div>
  {rows?.length?<div className="mt-4 space-y-3">{rows.map((r:any)=><article key={r.id} className="admin-course-row items-start"><span className="admin-course-symbol">{r.completed?<ClipboardCheck size={18}/>:<MessageCircle size={18}/>}</span><div className="admin-course-info min-w-0"><b>{names.get(r.user_id)||"عضو مِداد"}</b><small>{new Date(r.created_at).toLocaleString("ar-QA",{timeZone:"Asia/Qatar"})}</small>{r.response&&<p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-[#385441]">{r.response}</p>}</div><span className={r.completed?"admin-status published":"admin-status draft"}>{r.completed?"أتمّ النشاط":"أرسل إجابة"}</span></article>)}</div>:<div className="admin-empty"><Users size={25}/><b>لم تصل مشاركات بعد</b><p>ستظهر إجابات الأعضاء وإنجازاتهم هنا عند المشاركة.</p></div>}
  </section>
 </AdminFrame>;
}
