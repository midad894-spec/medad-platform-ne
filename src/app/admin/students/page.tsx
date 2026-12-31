import Link from "next/link";
import {requireStaffPermission} from "@/lib/admin-access";
import AdminFrame from "@/components/admin-frame";
import {Users,ArrowLeft,BookOpen,Clock3,AlertCircle,Search,Activity,CalendarCheck} from "lucide-react";

const dateLabel=(value?:string|null)=>value?new Intl.DateTimeFormat("ar-QA",{dateStyle:"medium",timeZone:"Asia/Qatar"}).format(new Date(value)):"—";
async function allRows(query:any){
 const rows:any[]=[];let start=0;
 while(true){const {data,error}=await query.range(start,start+999);if(error)throw new Error(error.message);rows.push(...(data||[]));if(!data||data.length<1000)break;start+=1000;}
 return rows;
}
function daysBetween(start:string|null,end:string|null){
 if(!start||!end)return 0;
 const a=new Date(start+"T12:00:00Z").getTime(),b=new Date(end+"T12:00:00Z").getTime();
 return Math.max(0,Math.floor((b-a)/86400000)+1);
}
export default async function StudentsAdmin({searchParams}:{searchParams:Promise<{q?:string;status?:string;course?:string;initiative?:string}>}){
 const {db}=await requireStaffPermission("manage_students");const filters=await searchParams;
 const q=(filters.q||"").trim().toLocaleLowerCase("ar"),statusFilter=filters.status||"all",courseFilter=filters.course||"all",initiativeFilter=filters.initiative||"all";
 const [students,enrollments,lessons,progress,initiatives,participations,logs]=await Promise.all([
  allRows(db.from("profiles").select("id,full_name,created_at").eq("role","member").order("created_at",{ascending:false})),
  allRows(db.from("enrollments").select("id,user_id,student_id,course_id,status,created_at,courses(title)").order("created_at",{ascending:false})),
  allRows(db.from("lessons").select("id,course_id")),
  allRows(db.from("lesson_progress").select("student_id,lesson_id,completed_at").order("completed_at",{ascending:false})),
  allRows(db.from("initiatives").select("id,title,start_date,end_date,status").order("created_at",{ascending:false})),
  allRows(db.from("initiative_participations").select("id,user_id,initiative_id,status,progress,created_at").order("created_at",{ascending:false})),
  allRows(db.from("initiative_daily_logs").select("id,participation_id,user_id,initiative_id,log_date,completed,quantity").order("log_date",{ascending:false}))
 ]);
 const lessonCourse=new Map(lessons.map((x:any)=>[x.id,x.course_id]));const lessonCounts=new Map<string,number>();
 for(const lesson of lessons)lessonCounts.set(lesson.course_id,(lessonCounts.get(lesson.course_id)||0)+1);
 const progressByStudent=new Map<string,any[]>();for(const row of progress){const list=progressByStudent.get(row.student_id)||[];list.push(row);progressByStudent.set(row.student_id,list);}
 const initiativeMap=new Map(initiatives.map((x:any)=>[x.id,x]));const logsByParticipation=new Map<string,any[]>();for(const log of logs){const list=logsByParticipation.get(log.participation_id)||[];list.push(log);logsByParticipation.set(log.participation_id,list);}
 const now=Date.now(),staleAfter=14*86400000;
 const records=students.map((student:any)=>{
  const studentEnrollments=enrollments.filter((e:any)=>(e.user_id===student.id||e.student_id===student.id));
  const studentProgress=progressByStudent.get(student.id)||[];
  const courses=studentEnrollments.map((enrollment:any)=>{
   const courseProgress=studentProgress.filter((row:any)=>lessonCourse.get(row.lesson_id)===enrollment.course_id);
   const total=lessonCounts.get(enrollment.course_id)||0,completed=Math.min(courseProgress.length,total||courseProgress.length);
   const percent=total?Math.round(completed/total*100):0,last=courseProgress[0]?.completed_at||null;
   let state=enrollment.status;if(enrollment.status==="active")state=!courseProgress.length?"not_started":last&&now-new Date(last).getTime()>staleAfter?"stalled":"active";
   return {...enrollment,completed,total,percent,last,state};
  });
  const studentParticipations=participations.filter((p:any)=>p.user_id===student.id);
  const studentInitiatives=studentParticipations.map((p:any)=>{
   const initiative=initiativeMap.get(p.initiative_id);const own=logsByParticipation.get(p.id)||[];
   const doneDays=new Set(own.filter((x:any)=>x.completed).map((x:any)=>x.log_date)).size;
   const totalDays=daysBetween(initiative?.start_date||null,initiative?.end_date||null);
   const percent=totalDays?Math.min(100,Math.round(doneDays/totalDays*100)):Math.max(0,Math.min(100,Number(p.progress)||0));
   const last=own[0]?.log_date||null;
   return {...p,title:initiative?.title||"مبادرة",doneDays,totalDays,percent,last};
  });
  return {...student,courses,initiatives:studentInitiatives,courseCount:courses.length,activeCount:courses.filter((c:any)=>c.status==="active").length,doneCount:courses.filter((c:any)=>c.status==="completed").length,stalledCount:courses.filter((c:any)=>c.state==="stalled").length,notStartedCount:courses.filter((c:any)=>c.state==="not_started").length};
 });
 const filtered=records.filter((s:any)=>{
  const matchesName=!q||(s.full_name||"").toLocaleLowerCase("ar").includes(q)||s.id.includes(q);
  const matchesCourse=courseFilter==="all"||s.courses.some((c:any)=>c.course_id===courseFilter);
  const matchesInitiative=initiativeFilter==="all"||s.initiatives.some((i:any)=>i.initiative_id===initiativeFilter);
  const matchesStatus=statusFilter==="all"||s.courses.some((c:any)=>c.state===statusFilter)||s.initiatives.some((i:any)=>statusFilter==="completed"?i.status==="completed":statusFilter==="active"?i.status==="active":false);
  return matchesName&&matchesCourse&&matchesInitiative&&matchesStatus;
 });
 const courseOptions=new Map<string,string>();for(const e of enrollments){const title=(e as any).courses?.title;if(title)courseOptions.set(e.course_id,title);}
 const activeTotal=records.reduce((n:number,s:any)=>n+s.activeCount,0),stalledTotal=records.reduce((n:number,s:any)=>n+s.stalledCount,0),notStartedTotal=records.reduce((n:number,s:any)=>n+s.notStartedCount,0);
 const activeInitiatives=records.reduce((n:number,s:any)=>n+s.initiatives.filter((i:any)=>i.status==="active").length,0);
 return <AdminFrame title="متابعة الطلاب" description="سجل موحّد لجميع الطلاب، وتقدمهم في الدورات والمبادرات، مع البحث والتصفية دون الاقتصار على عينة محدودة.">
  <div className="admin-stat-grid">
   <article className="admin-stat-card"><span className="admin-stat-icon"><Users size={21}/></span><div><small>إجمالي الطلاب</small><b>{records.length}</b><span>جميع الحسابات المسجلة</span></div></article>
   <article className="admin-stat-card"><span className="admin-stat-icon"><BookOpen size={21}/></span><div><small>تسجيلات الدورات النشطة</small><b>{activeTotal}</b><span>قيد الدراسة</span></div></article>
   <article className="admin-stat-card"><span className="admin-stat-icon"><CalendarCheck size={21}/></span><div><small>مشاركات المبادرات النشطة</small><b>{activeInitiatives}</b><span>مشاركات قائمة</span></div></article>
   <article className="admin-stat-card"><span className="admin-stat-icon"><AlertCircle size={21}/></span><div><small>يحتاجون متابعة</small><b>{stalledTotal}</b><span>لا إنجاز حديث في دورة</span></div></article>
   <article className="admin-stat-card"><span className="admin-stat-icon"><Clock3 size={21}/></span><div><small>لم يبدأوا</small><b>{notStartedTotal}</b><span>تسجيلات بلا إنجاز</span></div></article>
  </div>
  <section className="admin-panel mt-4">
   <div className="admin-panel-heading"><div><span className="section-eyebrow">لوحة المتابعة الشاملة</span><h2>الطلاب والبرامج</h2><p className="admin-panel-desc">تظهر هنا كل تسجيلات الدورات ومشاركات المبادرات لكل طالب، مع نسبة الإنجاز وآخر نشاط مسجل.</p></div><span className="admin-panel-icon"><Activity size={20}/></span></div>
   <form method="get" className="mb-5 grid gap-3 rounded-2xl border border-[#e8e4d8] bg-[#fbfaf6] p-4 md:grid-cols-2 xl:grid-cols-4">
    <label className="text-xs font-bold text-[#41694a]">بحث عن طالب<input name="q" defaultValue={filters.q||""} placeholder="الاسم أو معرّف الحساب" className="mt-2 w-full rounded-xl border border-[#e3e0d5] bg-white px-3 py-3 text-sm font-normal text-stone-700"/></label>
    <label className="text-xs font-bold text-[#41694a]">حالة المتابعة<select name="status" defaultValue={statusFilter} className="mt-2 w-full rounded-xl border border-[#e3e0d5] bg-white px-3 py-3 text-sm font-normal text-stone-700"><option value="all">كل الحالات</option><option value="active">قيد الدراسة / نشط</option><option value="stalled">متوقف عن التقدم</option><option value="not_started">لم يبدأ</option><option value="completed">مكتمل</option><option value="cancelled">ملغي</option></select></label>
    <label className="text-xs font-bold text-[#41694a]">الدورة<select name="course" defaultValue={courseFilter} className="mt-2 w-full rounded-xl border border-[#e3e0d5] bg-white px-3 py-3 text-sm font-normal text-stone-700"><option value="all">كل الدورات</option>{Array.from(courseOptions.entries()).map(([id,title])=><option key={id} value={id}>{title}</option>)}</select></label>
    <label className="text-xs font-bold text-[#41694a]">المبادرة<select name="initiative" defaultValue={initiativeFilter} className="mt-2 w-full rounded-xl border border-[#e3e0d5] bg-white px-3 py-3 text-sm font-normal text-stone-700"><option value="all">كل المبادرات</option>{initiatives.map((i:any)=><option key={i.id} value={i.id}>{i.title}</option>)}</select></label>
    <div className="flex items-end gap-2 md:col-span-2 xl:col-span-4"><button className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#174832] px-5 py-3 text-xs font-bold text-white"><Search size={15}/> تطبيق التصفية</button><Link href="/admin/students" className="rounded-xl border border-[#e3e0d5] bg-white px-4 py-3 text-xs font-bold text-stone-500">مسح التصفية</Link><Link href="/admin/course-progress" className="mr-auto inline-flex items-center gap-2 rounded-xl border border-[#dfe5d9] bg-white px-4 py-3 text-xs font-bold text-[#41694a]">عرض البرامج كلها <ArrowLeft size={14}/></Link></div>
   </form>
   <div className="mb-4 text-sm font-bold text-[#214632]">الطلاب المطابقون <span className="text-[#9b7a3d]">{filtered.length}</span></div>
   {filtered.length?filtered.map((student:any)=><article key={student.id} className="mb-4 rounded-2xl border border-[#e8e4d8] bg-white p-4 sm:p-5">
    <div className="flex flex-wrap items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#edf3eb] text-[#47734d]"><Users size={19}/></span><div className="min-w-0"><h3 className="font-extrabold text-[#214632]">{student.full_name||"طالب بلا اسم"}</h3><p className="mt-1 text-[11px] text-stone-400">انضم {dateLabel(student.created_at)} · {student.courseCount} دورة · {student.initiatives.length} مبادرة</p></div></div><div className="flex flex-wrap gap-2 text-[10px] font-bold"><span className="rounded-full bg-[#edf3eb] px-3 py-1.5 text-[#47734d]">{student.doneCount} دورة مكتملة</span><span className="rounded-full bg-[#fff7e7] px-3 py-1.5 text-[#98783b]">{student.stalledCount} متوقفة</span><span className="rounded-full bg-stone-100 px-3 py-1.5 text-stone-500">{student.notStartedCount} لم تبدأ</span></div></div>
    {student.courses.length>0&&<div className="mt-4"><h4 className="mb-2 flex items-center gap-2 text-xs font-extrabold text-[#31563d]"><BookOpen size={15}/> الدورات</h4><div className="grid gap-3 md:grid-cols-2">{student.courses.map((course:any)=><div key={course.id} className="rounded-xl border border-[#eeece4] bg-[#fcfbf8] p-3"><div className="flex items-start justify-between gap-2"><b className="text-xs leading-6 text-[#31563d]">{course.courses?.title||"دورة"}</b><span className="shrink-0 text-[10px] font-bold text-stone-500">{course.status==="completed"?"مكتمل":course.status==="cancelled"?"ملغي":course.state==="stalled"?"متوقف":course.state==="not_started"?"لم يبدأ":"قيد الدراسة"}</span></div><div className="mt-3 h-2 overflow-hidden rounded-full bg-[#e9ece5]"><div className="h-full rounded-full bg-[#56805b]" style={{width:course.percent+"%"}}/></div><div className="mt-2 flex flex-wrap justify-between gap-2 text-[10px] text-stone-500"><span>{course.completed} من {course.total} محاضرة · {course.percent}%</span><span>{course.last?"آخر إنجاز: "+dateLabel(course.last):"لا يوجد إنجاز مسجل"}</span></div></div>)}</div>}</div>}
    {student.initiatives.length>0&&<div className="mt-4"><h4 className="mb-2 flex items-center gap-2 text-xs font-extrabold text-[#31563d]"><CalendarCheck size={15}/> المبادرات</h4><div className="grid gap-3 md:grid-cols-2">{student.initiatives.map((initiative:any)=><div key={initiative.id} className="rounded-xl border border-[#e7e8dc] bg-[#fbfbf6] p-3"><div className="flex items-start justify-between gap-2"><b className="text-xs leading-6 text-[#31563d]">{initiative.title}</b><span className="text-[10px] font-bold text-stone-500">{initiative.status==="completed"?"مكتملة":initiative.status==="active"?"مستمرة":initiative.status}</span></div><div className="mt-3 h-2 overflow-hidden rounded-full bg-[#e9ece5]"><div className="h-full rounded-full bg-[#b69a58]" style={{width:initiative.percent+"%"}}/></div><div className="mt-2 flex flex-wrap justify-between gap-2 text-[10px] text-stone-500"><span>{initiative.doneDays} من {initiative.totalDays||"—"} يوم · {initiative.percent}%</span><span>{initiative.last?"آخر تسجيل: "+dateLabel(initiative.last):"لا يوجد تسجيل"}</span></div></div>)}</div></div>}
    {!student.courses.length&&!student.initiatives.length&&<p className="mt-4 rounded-xl bg-[#f8f6ef] p-3 text-xs text-stone-500">لا توجد تسجيلات أو مشاركات لهذا الطالب بعد.</p>}
   </article>):<div className="admin-empty"><Users size={27}/><b>لا توجد نتائج مطابقة</b><p>جرّب تغيير كلمات البحث أو عوامل التصفية.</p></div>}
   <p className="mt-4 text-[10px] leading-6 text-stone-400">يُحمّل السجل على دفعات متتابعة، ولا يقتصر على آخر 500 طالب أو 3000 تسجيل. «متوقف» يعني عدم تسجيل إنجاز لمحاضرة خلال 14 يومًا.</p>
  </section>
 </AdminFrame>;
}
