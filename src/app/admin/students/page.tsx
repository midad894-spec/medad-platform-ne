import Link from "next/link";
import {requireStaffPermission} from "@/lib/admin-access";
import AdminFrame from "@/components/admin-frame";
import {Users,ArrowLeft,BookOpen,Clock3,AlertCircle,Search,Activity} from "lucide-react";

type StudentStatus = "active"|"completed"|"cancelled"|"not_started"|"stalled";
const dateLabel=(value?:string|null)=>value?new Intl.DateTimeFormat("ar-QA",{dateStyle:"medium",timeZone:"Asia/Qatar"}).format(new Date(value)):"—";

export default async function StudentsAdmin({searchParams}:{searchParams:Promise<{q?:string;status?:string;course?:string}>}){
 const {db}=await requireStaffPermission("manage_students");
 const filters=await searchParams;
 const q=(filters.q||"").trim().toLocaleLowerCase("ar");
 const statusFilter=filters.status||"all";
 const courseFilter=filters.course||"all";
 const [{data:students,error:studentsError},{data:enrollments,error:enrollmentsError},{data:lessons,error:lessonsError},{data:progress,error:progressError}]=await Promise.all([
  db.from("profiles").select("id,full_name,age,nationality,gender,residence_country,phone,custom_fields,created_at").eq("role","member").order("created_at",{ascending:false}).limit(500),
  db.from("enrollments").select("id,user_id,student_id,course_id,status,created_at,courses(title)").order("created_at",{ascending:false}).limit(3000),
  db.from("lessons").select("id,course_id").limit(5000),
  db.from("lesson_progress").select("student_id,lesson_id,completed_at").order("completed_at",{ascending:false}).limit(10000)
 ]);
 if(studentsError||enrollmentsError||lessonsError||progressError) throw new Error("تعذّر تحميل بيانات المتابعة التعليمية. راجع صلاحيات الجداول واتصال قاعدة البيانات.");

 const {data:registrationSettings}=await db.from("registration_form_settings").select("fields").eq("id",true).maybeSingle();const customLabels=new Map(((registrationSettings?.fields||[]) as any[]).map(field=>[field.key,field.label]));
 const lessonCourse=new Map((lessons||[]).map((lesson:any)=>[lesson.id,lesson.course_id]));
 const lessonCounts=new Map<string,number>();
 for(const lesson of lessons||[]) lessonCounts.set(lesson.course_id,(lessonCounts.get(lesson.course_id)||0)+1);
 const progressByStudent=new Map<string,any[]>();
 for(const row of progress||[]){const list=progressByStudent.get(row.student_id)||[];list.push(row);progressByStudent.set(row.student_id,list);}
 const now=Date.now();const staleAfter=14*24*60*60*1000;
 const records=(students||[]).map((student:any)=>{
  const studentEnrollments=(enrollments||[]).filter((e:any)=>e.user_id===student.id||e.student_id===student.id);
  const studentProgress=progressByStudent.get(student.id)||[];
  const courses=studentEnrollments.map((enrollment:any)=>{
   const courseProgress=studentProgress.filter((row:any)=>lessonCourse.get(row.lesson_id)===enrollment.course_id);
   const total=lessonCounts.get(enrollment.course_id)||0;
   const completed=Math.min(courseProgress.length,total||courseProgress.length);
   const percent=total?Math.round(completed/total*100):0;
   const last=courseProgress[0]?.completed_at||null;
   let state:StudentStatus=enrollment.status;
   if(enrollment.status==="active") state=!courseProgress.length?"not_started":last&&now-new Date(last).getTime()>staleAfter?"stalled":"active";
   return {...enrollment,completed,total,percent,last,state};
  });
  return {...student,courses,courseCount:courses.length,activeCount:courses.filter((c:any)=>c.status==="active").length,doneCount:courses.filter((c:any)=>c.status==="completed").length,stalledCount:courses.filter((c:any)=>c.state==="stalled").length,notStartedCount:courses.filter((c:any)=>c.state==="not_started").length};
 });
 const filtered=records.filter((student:any)=>{
  const matchesName=!q||(student.full_name||"").toLocaleLowerCase("ar").includes(q)||student.id.includes(q);
  const matchesCourse=courseFilter==="all"||student.courses.some((c:any)=>c.course_id===courseFilter);
  const matchesStatus=statusFilter==="all"||student.courses.some((c:any)=>c.state===statusFilter);
  return matchesName&&matchesCourse&&matchesStatus;
 });
 const courseOptions=new Map<string,string>();
 for(const enrollment of enrollments||[]){const title=(enrollment as any).courses?.title;if(title)courseOptions.set((enrollment as any).course_id,title);}
 const activeTotal=records.reduce((sum:number,s:any)=>sum+s.activeCount,0);
 const stalledTotal=records.reduce((sum:number,s:any)=>sum+s.stalledCount,0);
 const notStartedTotal=records.reduce((sum:number,s:any)=>sum+s.notStartedCount,0);
 const completedTotal=records.reduce((sum:number,s:any)=>sum+s.doneCount,0);

 return <AdminFrame title="إدارة الطلاب" description="متابعة الالتحاقات والتقدم الفعلي في الدورات، مع إبراز من يحتاج إلى متابعة تعليمية.">
  <div className="admin-stat-grid">
   <article className="admin-stat-card"><span className="admin-stat-icon"><Users size={21}/></span><div><small>الطلاب</small><b>{records.length}</b><span>حسابًا ضمن آخر 500 حساب</span></div></article>
   <article className="admin-stat-card"><span className="admin-stat-icon"><BookOpen size={21}/></span><div><small>التحاقات نشطة</small><b>{activeTotal}</b><span>دورات قيد الدراسة</span></div></article>
   <article className="admin-stat-card"><span className="admin-stat-icon"><AlertCircle size={21}/></span><div><small>يحتاجون متابعة</small><b>{stalledTotal}</b><span>لم يسجلوا إنجازًا منذ 14 يومًا</span></div></article>
   <article className="admin-stat-card"><span className="admin-stat-icon"><Clock3 size={21}/></span><div><small>لم يبدأوا بعد</small><b>{notStartedTotal}</b><span>التحاقات نشطة بلا إنجاز مسجل</span></div></article>
  </div>
  <section className="admin-panel mt-4">
   <div className="admin-panel-heading"><div><span className="section-eyebrow">متابعة تعليمية</span><h2>سجل الطلاب وتقدم الدورات</h2></div><span className="admin-panel-icon"><Activity size={20}/></span></div>
   <form method="get" className="mb-5 grid gap-3 rounded-2xl border border-[#e8e4d8] bg-[#fbfaf6] p-4 md:grid-cols-[minmax(0,1fr)_190px_190px_auto]">
    <label className="text-xs font-bold text-[#41694a]">بحث عن طالب<input name="q" defaultValue={filters.q||""} placeholder="الاسم أو معرّف الحساب" className="mt-2 w-full rounded-xl border border-[#e3e0d5] bg-white px-3 py-3 text-sm font-normal text-stone-700 outline-none focus:border-[#8da88c]"/></label>
    <label className="text-xs font-bold text-[#41694a]">حالة المتابعة<select name="status" defaultValue={statusFilter} className="mt-2 w-full rounded-xl border border-[#e3e0d5] bg-white px-3 py-3 text-sm font-normal text-stone-700"><option value="all">كل الحالات</option><option value="active">قيد الدراسة</option><option value="stalled">متوقف عن التقدم</option><option value="not_started">لم يبدأ</option><option value="completed">مكتمل</option><option value="cancelled">ملغي</option></select></label>
    <label className="text-xs font-bold text-[#41694a]">الدورة<select name="course" defaultValue={courseFilter} className="mt-2 w-full rounded-xl border border-[#e3e0d5] bg-white px-3 py-3 text-sm font-normal text-stone-700"><option value="all">كل الدورات</option>{Array.from(courseOptions.entries()).map(([id,title])=><option key={id} value={id}>{title}</option>)}</select></label>
    <div className="flex items-end gap-2"><button className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#174832] px-4 py-3 text-xs font-bold text-white"><Search size={15}/> تطبيق</button><Link href="/admin/students" className="rounded-xl border border-[#e3e0d5] bg-white px-4 py-3 text-xs font-bold text-stone-500">مسح</Link></div>
   </form>
   <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div className="text-sm font-bold text-[#214632]">النتائج <span className="text-[#9b7a3d]">{filtered.length}</span></div><Link href="/admin/enrollments" className="inline-flex items-center gap-2 text-xs font-bold text-[#47734d]">إدارة التسجيلات <ArrowLeft size={14}/></Link></div>
   {filtered.length?filtered.map((student:any)=><article key={student.id} className="mb-4 rounded-2xl border border-[#e8e4d8] bg-white p-4 sm:p-5">
    <div className="flex flex-wrap items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#edf3eb] text-[#47734d]"><Users size={19}/></span><div className="min-w-0"><h3 className="truncate font-extrabold text-[#214632]">{student.full_name||"طالب بلا اسم"}</h3><p className="mt-1 text-[11px] text-stone-400">انضم {dateLabel(student.created_at)} · {student.courseCount} تسجيل</p>{(()=>{const details=[student.age?`العمر: ${student.age}`:null,student.nationality?`الجنسية: ${student.nationality}`:null,student.gender?`الجنس: ${student.gender==="male"?"ذكر":"أنثى"}`:null,student.residence_country?`الإقامة: ${student.residence_country}`:null,student.phone?`الهاتف: ${student.phone}`:null,...Object.entries(student.custom_fields||{}).filter(([,v])=>v!==null&&v!==undefined&&String(v).trim()!=="").map(([k,v])=>`${customLabels.get(k)||k}: ${v}`)].filter(Boolean);return details.length?<p className="mt-2 text-[11px] leading-6 text-[#667365]">{details.join(" · ")}</p>:null;})()}</div></div><div className="flex flex-wrap gap-2 text-[10px] font-bold"><span className="rounded-full bg-[#edf3eb] px-3 py-1.5 text-[#47734d]">{student.doneCount} مكتمل</span><span className="rounded-full bg-[#fff7e7] px-3 py-1.5 text-[#98783b]">{student.stalledCount} متوقف</span><span className="rounded-full bg-stone-100 px-3 py-1.5 text-stone-500">{student.notStartedCount} لم يبدأ</span></div></div>
    {student.courses.length?<div className="mt-4 grid gap-3 md:grid-cols-2">{student.courses.map((course:any)=><div key={course.id} className="rounded-xl border border-[#eeece4] bg-[#fcfbf8] p-3"><div className="flex items-start justify-between gap-2"><b className="text-xs leading-6 text-[#31563d]">{course.courses?.title||"دورة"}</b><span className="shrink-0 text-[10px] font-bold text-stone-500">{course.status==="completed"?"مكتمل":course.status==="cancelled"?"ملغي":course.state==="stalled"?"متوقف":course.state==="not_started"?"لم يبدأ":"قيد الدراسة"}</span></div><div className="mt-3 h-2 overflow-hidden rounded-full bg-[#e9ece5]"><div className="h-full rounded-full bg-[#56805b]" style={{width:course.percent+"%"}}/></div><div className="mt-2 flex flex-wrap justify-between gap-2 text-[10px] text-stone-500"><span>{course.completed} من {course.total} محاضرة · {course.percent}%</span><span>{course.last?"آخر إنجاز: "+dateLabel(course.last):"لا يوجد إنجاز مسجل"}</span></div></div>)}</div>:<p className="mt-4 rounded-xl bg-[#f8f6ef] p-3 text-xs text-stone-500">لم يسجل الطالب في أي دورة بعد.</p>}
   </article>):<div className="admin-empty"><Users size={27}/><b>لا توجد نتائج مطابقة</b><p>جرّب تغيير كلمات البحث أو عوامل التصفية.</p></div>}
   <p className="mt-4 text-[10px] leading-6 text-stone-400">حالة «متوقف» تعني عدم تسجيل إنجاز لمحاضرة خلال آخر 14 يومًا، ولا تعني حكمًا على نشاط الطالب خارج المنصة. بيانات العرض محدودة بآخر 500 طالب و3000 تسجيل و5000 محاضرة و10000 إنجاز.</p>
  </section>
 </AdminFrame>;
}
