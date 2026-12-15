import Link from "next/link";
import {notFound} from "next/navigation";
import {requireStaffPermission} from "@/lib/admin-access";
import {addModule,addLesson,addLessonResource,renameModule,moveModule,updateLesson,moveLesson} from "./actions";
import QuizSection from "./quiz-section";
import {ArrowDown,ArrowUp,BookOpen,ExternalLink,FilePlus2,Layers3,Plus,Save,Video} from "lucide-react";

export default async function ManageCourse({params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 const {db}=await requireStaffPermission("manage_courses");
 const [{data:course},{data:quizzes},{data:modules}]=await Promise.all([
  db.from("courses").select("id,title,description,level,category,published").eq("id",id).maybeSingle(),
  db.from("quizzes").select("id,title,pass_percentage,published,quiz_questions(id,question,options,correct_option,sort_order)").eq("course_id",id).order("title"),
  db.from("course_modules").select("id,title,sort_order,lessons(id,title,content,video_url,file_url,sort_order,is_preview,lesson_resources(id,title,provider,url,sort_order))").eq("course_id",id).order("sort_order")
 ]);
 if(!course)notFound();
 return <main className="min-h-screen bg-[#f7f5ee] text-[#183d2d]" dir="rtl">
  <header className="border-b border-[#e7e1d3] bg-white"><div className="container flex min-h-20 items-center justify-between gap-3 py-3"><Link href="/" className="text-2xl font-bold">مِداد</Link><Link href="/admin/courses" className="rounded-xl border border-[#d9dfd6] px-4 py-2 text-sm font-bold">العودة إلى الدورات</Link></div></header>
  <div className="container max-w-5xl py-8">
   <div className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-bold text-[#a17d37]">إدارة المحتوى التعليمي</p><h1 className="mt-2 text-3xl font-bold">{course.title}</h1><p className="mt-2 text-sm text-stone-500">{course.category||"دون تصنيف"} · {course.level||"مستوى عام"} · {course.published?"منشورة للطلاب":"مسودة"}</p></div><Link href={"/courses/"+id} className="inline-flex items-center gap-2 text-sm font-bold text-[#286044]">معاينة الدورة <ExternalLink size={15}/></Link></div>
   <section className="rounded-3xl border border-[#e6e0d3] bg-white p-5 shadow-sm sm:p-7"><div className="flex items-center gap-3"><span className="rounded-xl bg-[#edf3ed] p-3"><Layers3 size={21}/></span><div><h2 className="text-xl font-bold">إضافة وحدة تعليمية</h2><p className="mt-1 text-sm text-stone-500">قسّم الدورة إلى وحدات مرتبة تسهّل متابعة المحتوى.</p></div></div><form action={addModule.bind(null,id)} className="mt-5 flex flex-col gap-3 sm:flex-row"><input name="title" required maxLength={160} placeholder="اسم الوحدة الجديدة" className="min-w-0 flex-1 rounded-xl border border-stone-200 bg-[#fffefa] p-3 outline-none focus:border-[#47765a]"/><button className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#174832] px-6 py-3 font-bold text-white"><Plus size={17}/> إضافة الوحدة</button></form></section>
   <div className="mt-7 space-y-6">
    {modules?.map((m:any,index:number)=><section key={m.id} className="overflow-hidden rounded-3xl border border-[#e6e0d3] bg-white shadow-sm">
     <div className="border-b border-[#eee9df] bg-[#fbfaf6] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#174832] text-sm font-bold text-white">{String(index+1).padStart(2,"0")}</span><div><span className="text-xs text-stone-500">الوحدة التعليمية</span><h2 className="text-xl font-bold">{m.title}</h2></div></div><div className="flex items-center gap-2"><form action={moveModule.bind(null,id,m.id,"up")}><button aria-label="تقديم الوحدة" title="تقديم الوحدة" disabled={index===0} className="rounded-lg border p-2 disabled:opacity-30"><ArrowUp size={16}/></button></form><form action={moveModule.bind(null,id,m.id,"down")}><button aria-label="تأخير الوحدة" title="تأخير الوحدة" disabled={index===(modules?.length||0)-1} className="rounded-lg border p-2 disabled:opacity-30"><ArrowDown size={16}/></button></form></div></div>
      <form action={renameModule.bind(null,id,m.id)} className="mt-4 flex flex-col gap-2 sm:flex-row"><input name="title" required defaultValue={m.title} aria-label="اسم الوحدة" className="min-w-0 flex-1 rounded-lg border border-stone-200 p-2.5 text-sm"/><button className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#b9cbbb] px-4 py-2 text-sm font-bold text-[#24563b]"><Save size={15}/> حفظ اسم الوحدة</button></form>
     </div>
     <div className="space-y-4 p-4 sm:p-6">
      {m.lessons?.map((l:any,lessonIndex:number)=><article key={l.id} className="rounded-2xl border border-[#e9e5dc] p-4 sm:p-5">
       <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><BookOpen size={17} className="text-[#98783c]"/><h3 className="font-bold">{l.title}</h3><span className="rounded-full bg-[#f3f0e8] px-2 py-1 text-[10px] text-stone-600">{l.is_preview?"معاينة مجانية":"درس"}</span></div><div className="flex items-center gap-2"><form action={moveLesson.bind(null,id,m.id,l.id,"up")}><button title="تقديم الدرس" aria-label="تقديم الدرس" disabled={lessonIndex===0} className="rounded-lg border p-2 disabled:opacity-30"><ArrowUp size={15}/></button></form><form action={moveLesson.bind(null,id,m.id,l.id,"down")}><button title="تأخير الدرس" aria-label="تأخير الدرس" disabled={lessonIndex===m.lessons.length-1} className="rounded-lg border p-2 disabled:opacity-30"><ArrowDown size={15}/></button></form></div></div>
       <form action={updateLesson.bind(null,id,m.id,l.id)} className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-bold text-stone-600 sm:col-span-2">عنوان الدرس<input name="title" required defaultValue={l.title} className="mt-1 w-full rounded-lg border border-stone-200 p-3 text-sm font-normal text-stone-800"/></label>
        <label className="text-xs font-bold text-stone-600 sm:col-span-2">وصف الدرس أو محتواه<textarea name="content" defaultValue={l.content||""} rows={3} className="mt-1 w-full rounded-lg border border-stone-200 p-3 text-sm font-normal text-stone-800" placeholder="اكتب وصفًا أو تمهيدًا للدرس..."/></label>
        <label className="text-xs font-bold text-stone-600">رابط الفيديو<input name="video_url" type="url" dir="ltr" defaultValue={l.video_url||""} placeholder="https://" className="mt-1 w-full rounded-lg border border-stone-200 p-3 text-sm font-normal"/></label>
        <label className="text-xs font-bold text-stone-600">رابط الملف أو الملزمة<input name="file_url" type="url" dir="ltr" defaultValue={l.file_url||""} placeholder="https://" className="mt-1 w-full rounded-lg border border-stone-200 p-3 text-sm font-normal"/></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_preview" defaultChecked={!!l.is_preview}/> إتاحة الدرس للمعاينة المجانية</label>
        <div className="sm:col-span-2"><button className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#174832] px-4 py-3 text-sm font-bold text-white sm:w-auto"><Save size={16}/> حفظ تعديلات الدرس</button></div>
       </form>
       <div className="mt-5 border-t border-dashed border-stone-200 pt-4"><h4 className="mb-3 flex items-center gap-2 text-sm font-bold"><Video size={16}/> مصادر الدرس</h4>{l.lesson_resources?.length?<div className="mb-4 space-y-2">{l.lesson_resources.map((r:any)=><a key={r.id} href={r.url} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-3 rounded-lg bg-[#f7f6f1] px-3 py-2 text-xs text-[#24563b]"><span>{r.title} · {r.provider}</span><ExternalLink size={13}/></a>)}</div>:<p className="mb-3 text-xs text-stone-500">لم تُضف مصادر لهذا الدرس بعد.</p>}
        <form action={addLessonResource.bind(null,id,l.id)} className="grid gap-2 sm:grid-cols-[1fr_140px_1fr_auto]"><input name="title" required placeholder="اسم المصدر" className="min-w-0 rounded-lg border p-2.5 text-xs"/><select name="provider" className="rounded-lg border p-2.5 text-xs"><option value="youtube">يوتيوب</option><option value="telegram">تيليجرام</option><option value="soundcloud">ساوندكلاود</option><option value="website">موقع خارجي</option><option value="file">ملف</option></select><input name="url" type="url" required placeholder="رابط المصدر https://" dir="ltr" className="min-w-0 rounded-lg border p-2.5 text-xs"/><button className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#b9cbbb] px-3 py-2 text-xs font-bold text-[#24563b]"><FilePlus2 size={14}/> إضافة</button></form>
       </div>
      </article>)}
      <form action={addLesson.bind(null,id,m.id)} className="rounded-2xl border border-dashed border-[#c9d4c7] bg-[#f9fbf7] p-4"><h3 className="mb-3 flex items-center gap-2 font-bold"><Plus size={17}/> إضافة درس إلى هذه الوحدة</h3><div className="grid gap-3 sm:grid-cols-2"><input name="title" required placeholder="عنوان الدرس" className="rounded-lg border p-3 text-sm"/><input name="video_url" type="url" dir="ltr" placeholder="رابط الفيديو (اختياري)" className="rounded-lg border p-3 text-sm"/><textarea name="content" placeholder="وصف الدرس أو محتواه" className="rounded-lg border p-3 text-sm sm:col-span-2"/><input name="file_url" type="url" dir="ltr" placeholder="رابط ملف أو مادة تعليمية (اختياري)" className="rounded-lg border p-3 text-sm"/><label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_preview"/> إتاحة الدرس كمعاينة</label><button className="rounded-xl bg-[#174832] p-3 text-sm font-bold text-white sm:col-span-2">حفظ الدرس الجديد</button></div></form>
     </div>
    </section>)}
    {!modules?.length&&<div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-500">لم تُضف وحدات لهذه الدورة بعد. ابدأ بإضافة الوحدة الأولى أعلاه.</div>}
   </div>
   <QuizSection courseId={id} quizzes={quizzes||[]}/>
  </div>
 </main>;
}
