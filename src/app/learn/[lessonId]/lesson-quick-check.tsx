"use client";

import {useState} from "react";
import {CheckCircle2,RotateCcw,Sparkles,XCircle} from "lucide-react";

type Question={question:string;options:string[];correctIndex:number;explanation?:string};
export default function LessonQuickCheck({questions}:{questions:Question[]}){
 const [answers,setAnswers]=useState<Record<number,number>>({});
 const [showResults,setShowResults]=useState(false);
 const score=questions.reduce((sum,q,i)=>sum+(answers[i]===q.correctIndex?1:0),0);
 return <section className="mt-6 rounded-2xl border border-[#e4e9e1] bg-[#f8faf6] p-5 sm:p-6">
  <div className="flex flex-wrap items-center justify-between gap-2"><div><span className="text-[10px] font-bold text-[#a1844a]">تثبيت الفهم</span><h3 className="mt-1 text-lg font-extrabold text-[#1d6b5c]">أسئلة تفاعلية على المحاضرة</h3></div><span className="rounded-full bg-white px-3 py-1.5 text-[10px] font-bold text-[#55765e]">{questions.length} أسئلة</span></div>
  <div className="mt-4 space-y-4">{questions.map((q,i)=>{const selected=answers[i];const correct=selected===q.correctIndex;return <article key={i} className="rounded-xl border border-[#e4e9e1] bg-white p-4"><div className="text-xs font-extrabold text-[#98783d]">السؤال {i+1}</div><h4 className="mt-2 text-sm font-bold leading-7 text-[#214632]">{q.question}</h4><div className="mt-3 grid gap-2">{q.options.map((option,j)=>{const active=selected===j;const reveal=showResults&&j===q.correctIndex;return <button key={j} type="button" disabled={showResults} onClick={()=>setAnswers(prev=>({...prev,[i]:j}))} className={`rounded-xl border px-3 py-3 text-right text-xs leading-6 transition ${reveal?"border-[#9dbb9b] bg-[#edf5eb] text-[#286044]":active?"border-[#c5a96c] bg-[#f8f2e5] text-[#725c32]":"border-stone-200 bg-white text-stone-600 hover:border-[#b7cbb7]"}`}>{option}</button>})}</div>{showResults&&<div className={`mt-3 rounded-lg px-3 py-2 text-xs leading-6 ${correct?"bg-[#edf5eb] text-[#286044]":"bg-[#fbefed] text-[#9b5146]"}`}>{correct?"إجابة صحيحة، أحسنت.":"ليست هذه الإجابة الصحيحة."} {q.explanation||""}</div>}</article>})}</div>
  {!showResults?<button type="button" disabled={Object.keys(answers).length!==questions.length} onClick={()=>setShowResults(true)} className="mt-4 w-full rounded-xl bg-[#1d7464] px-4 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">تحقق من الإجابات</button>:<div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-4"><div className="flex items-center gap-2 text-sm font-extrabold text-[#214632]"><Sparkles size={17} className="text-[#a1844a]"/> نتيجتك: {score} من {questions.length}</div><button type="button" onClick={()=>{setAnswers({});setShowResults(false);}} className="inline-flex items-center gap-2 rounded-lg border border-[#dce5db] px-3 py-2 text-xs font-bold text-[#41694a]"><RotateCcw size={14}/> إعادة المحاولة</button></div>}
 </section>;
}
