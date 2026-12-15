import {addQuiz,addQuestion,updateQuiz,updateQuestion,moveQuestion} from "./quiz-actions";
import {ArrowDown,ArrowUp,CheckCircle2,ClipboardList,Plus,Save} from "lucide-react";
export default function QuizSection({courseId,quizzes}:{courseId:string,quizzes:any[]}){
 return <section className="mt-8 rounded-3xl border border-[#e6e0d3] bg-white p-5 shadow-sm sm:p-7" dir="rtl">
  <div className="flex items-center gap-3"><span className="rounded-xl bg-[#edf3ed] p-3"><ClipboardList size={21}/></span><div><h2 className="text-xl font-bold text-[#183d2d]">إدارة الاختبارات</h2><p className="mt-1 text-sm text-stone-500">إنشاء الاختبارات وتحرير الأسئلة والإجابات وترتيبها.</p></div></div>
  <form action={addQuiz.bind(null,courseId)} className="mt-5 grid gap-3 rounded-2xl bg-[#f8f7f2] p-4 sm:grid-cols-2">
   <label className="text-xs font-bold text-stone-600 sm:col-span-2">عنوان الاختبار<input name="title" required maxLength={180} placeholder="مثال: اختبار الوحدة الأولى" className="mt-1 w-full rounded-xl border border-stone-200 bg-white p-3 text-sm font-normal"/></label>
   <label className="text-xs font-bold text-stone-600">نسبة النجاح المطلوبة %<input name="pass_percentage" type="number" min="1" max="100" defaultValue="70" required className="mt-1 w-full rounded-xl border border-stone-200 bg-white p-3 text-sm font-normal"/></label>
   <label className="flex items-center gap-2 self-end pb-3 text-sm"><input type="checkbox" name="published"/> نشر الاختبار فورًا</label>
   <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#174832] p-3 font-bold text-white sm:col-span-2"><Plus size={17}/> إنشاء الاختبار</button>
  </form>
  <div className="mt-6 space-y-5">
   {quizzes.map((q:any)=><article key={q.id} className="overflow-hidden rounded-2xl border border-[#e7e1d5]">
    <div className="bg-[#fbfaf6] p-4 sm:p-5"><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold text-[#183d2d]">{q.title}</h3><span className={q.published?"rounded-full bg-[#e8f2e8] px-3 py-1 text-xs text-[#28603b]":"rounded-full bg-stone-100 px-3 py-1 text-xs text-stone-600"}>{q.published?"منشور":"مسودة"}</span></div>
     <form action={updateQuiz.bind(null,courseId,q.id)} className="grid gap-2 sm:grid-cols-[1fr_150px_auto_auto]"><input name="title" required defaultValue={q.title} aria-label="عنوان الاختبار" className="min-w-0 rounded-lg border border-stone-200 p-2.5 text-sm"/><input name="pass_percentage" type="number" min="1" max="100" required defaultValue={q.pass_percentage??70} aria-label="نسبة النجاح" className="rounded-lg border border-stone-200 p-2.5 text-sm"/><label className="flex items-center gap-2 text-xs"><input type="checkbox" name="published" defaultChecked={!!q.published}/> منشور</label><button className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#b9cbbb] px-3 py-2 text-xs font-bold text-[#24563b]"><Save size={14}/> حفظ</button></form>
    </div>
    <div className="space-y-4 p-4 sm:p-5">
     <div className="flex items-center justify-between"><h4 className="font-bold text-[#244b35]">أسئلة الاختبار ({q.quiz_questions?.length||0})</h4></div>
     {(q.quiz_questions||[]).map((item:any,index:number)=><div key={item.id} className="rounded-xl border border-stone-200 p-3 sm:p-4">
      <div className="mb-3 flex items-center justify-between gap-2"><span className="text-xs font-bold text-stone-500">السؤال {index+1}</span><div className="flex gap-1"><form action={moveQuestion.bind(null,courseId,q.id,item.id,"up")}><button title="تقديم السؤال" aria-label="تقديم السؤال" disabled={index===0} className="rounded-lg border p-2 disabled:opacity-30"><ArrowUp size={14}/></button></form><form action={moveQuestion.bind(null,courseId,q.id,item.id,"down")}><button title="تأخير السؤال" aria-label="تأخير السؤال" disabled={index===q.quiz_questions.length-1} className="rounded-lg border p-2 disabled:opacity-30"><ArrowDown size={14}/></button></form></div></div>
      <form action={updateQuestion.bind(null,courseId,q.id,item.id)} className="space-y-3">
       <label className="block text-xs font-bold text-stone-600">نص السؤال<textarea name="question" required defaultValue={item.question} rows={2} className="mt-1 w-full rounded-lg border border-stone-200 p-3 text-sm font-normal text-stone-800"/></label>
       <label className="block text-xs font-bold text-stone-600">الخيارات (اكتبها كلّها بصيغة JSON)<textarea name="options" required defaultValue={JSON.stringify(item.options||[],null,2)} dir="ltr" rows={Math.min(8,Math.max(3,(item.options||[]).length+1))} className="mt-1 w-full rounded-lg border border-stone-200 p-3 text-left text-sm font-normal text-stone-800"/></label>
       <div className="grid gap-2 sm:grid-cols-[1fr_auto]"><label className="text-xs font-bold text-stone-600">رقم الإجابة الصحيحة (يبدأ من صفر)<input name="correct_option" type="number" min="0" max="7" required defaultValue={item.correct_option??0} className="mt-1 w-full rounded-lg border border-stone-200 p-2.5 text-sm font-normal"/></label><button className="inline-flex items-center justify-center gap-2 self-end rounded-xl bg-[#174832] px-5 py-3 text-sm font-bold text-white"><Save size={15}/> حفظ السؤال</button></div>
       <p className="flex items-center gap-1 text-[11px] text-stone-500"><CheckCircle2 size={13}/> الإجابة الصحيحة محفوظة برقم الخيار، وليس بنصّه.</p>
      </form>
     </div>)}
     <form action={addQuestion.bind(null,courseId,q.id)} className="rounded-xl border border-dashed border-[#c7d4c5] bg-[#f8fbf7] p-4">
      <h5 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#244b35]"><Plus size={16}/> إضافة سؤال جديد</h5>
      <div className="grid gap-3"><input name="question" required placeholder="اكتب نص السؤال" className="rounded-lg border border-stone-200 p-3 text-sm"/><textarea name="options" required dir="ltr" rows={4} defaultValue={'["الخيار الأول","الخيار الثاني","الخيار الثالث","الخيار الرابع"]'} className="rounded-lg border border-stone-200 p-3 text-left text-sm"/><label className="text-xs font-bold text-stone-600">رقم الإجابة الصحيحة<input name="correct_option" type="number" min="0" max="7" defaultValue="0" required className="mt-1 w-full rounded-lg border border-stone-200 p-2.5 text-sm font-normal"/></label><button className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#174832] p-3 text-sm font-bold text-white"><Plus size={15}/> إضافة السؤال</button></div>
     </form>
    </div>
   </article>)}
   {!quizzes.length&&<p className="rounded-xl bg-[#f8f7f2] p-5 text-center text-sm text-stone-500">لا توجد اختبارات لهذه الدورة حتى الآن.</p>}
  </div>
 </section>;
}
