import Link from "next/link";
import {redirect,notFound} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {completeLesson} from "./actions";
import {CheckCircle2,PlayCircle,Headphones,FileText,ArrowRight,LockKeyhole} from "lucide-react";

function youtubeEmbed(url:string){try{const parsed=new URL(url);let id="";if(parsed.hostname.includes("youtu.be"))id=parsed.pathname.slice(1);else if(parsed.hostname.includes("youtube.com"))id=parsed.searchParams.get("v")||parsed.pathname.split("/").filter(Boolean).pop()||"";return id?`https://www.youtube-nocookie.com/embed/${id}`:url;}catch{return url;}}
function isVideoFile(url:string){return /\.(mp4|webm|mov)(\?|#|$)/i.test(url);}
function formatDate(value:string){return new Intl.DateTimeFormat("ar-QA",{dateStyle:"full",timeStyle:"short",timeZone:"Asia/Qatar"}).format(new Date(value));}

export default async function LessonPage({params}:{params:Promise<{lessonId:string}>}){
 const {lessonId}=await params;const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)redirect("/login");
 const {data:releaseRows}=await db.rpc("get_lesson_release_info",{p_lesson_id:lessonId});
 const releaseInfo=releaseRows?.[0];if(!releaseInfo)notFound();
 if(releaseInfo.release_at&&new Date(releaseInfo.release_at).getTime()>Date.now()){return <main dir="rtl" className="min-h-screen bg-[#f7f6f0]"><header className="border-b bg-white"><div className="container flex h-20 items-center justify-between"><Link href="/" className="text-2xl font-bold text-[#123d2c]">مِداد</Link><Link href="/dashboard" className="text-sm underline">مساحة الطالب</Link></div></header><section className="container max-w-2xl py-16"><div className="rounded-3xl border border-[#e7e0cf] bg-white p-8 text-center shadow-sm"><span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#f4eedf] text-[#9b7a3d]"><LockKeyhole size={28}/></span><h1 className="mt-5 text-2xl font-bold text-[#173d32]">هذا الدرس لم يُفتح بعد</h1><p className="mt-3 leading-8 text-stone-500">سيكون الدرس متاحًا في الموعد المحدد، ويمكنك العودة إليه بعد ذلك.</p><p className="mt-4 rounded-xl bg-[#f8f5eb] p-4 text-sm font-bold text-[#8d6d2f]">{formatDate(releaseInfo.release_at)}</p><Link href={"/courses/"+releaseInfo.course_id} className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#1d7464] px-6 py-3 font-bold text-white">العودة إلى الدورة <ArrowRight size={16}/></Link></div></section></main>;}
 const {data:lesson}=await db.from("lessons").select("id,title,description,content,video_url,audio_url,pdf_url,file_url,video_path,audio_path,pdf_path,release_at,is_preview,module_id,course_id,course_modules(course_id,title,courses(title)),lesson_resources(id,title,provider,url,sort_order)").eq("id",lessonId).maybeSingle();
 if(!lesson)notFound();
 const moduleData=lesson.course_modules as any;const courseId=moduleData?.course_id||lesson.course_id;
 const [{data:enrollment},{data:profile}]=await Promise.all([db.from("enrollments").select("id,status").eq("user_id",user.id).eq("course_id",courseId).in("status",["active","completed"]).maybeSingle(),db.from("profiles").select("role").eq("id",user.id).maybeSingle()]);
 if(!lesson.is_preview&&!enrollment&&profile?.role!=="admin")redirect("/courses/"+courseId);
 const canTrack=enrollment?.status==="active";
 const [{data:done},{data:videoSigned},{data:audioSigned},{data:pdfSigned}]=await Promise.all([
  db.from("lesson_progress").select("id").eq("lesson_id",lessonId).eq("student_id",user.id).maybeSingle(),
  lesson.video_path?db.storage.from("course-media").createSignedUrl(lesson.video_path,3600):Promise.resolve({data:null}),
  lesson.audio_path?db.storage.from("course-media").createSignedUrl(lesson.audio_path,3600):Promise.resolve({data:null}),
  lesson.pdf_path?db.storage.from("course-media").createSignedUrl(lesson.pdf_path,3600):Promise.resolve({data:null})
 ]);
 const videoSrc=videoSigned?.data?.signedUrl||lesson.video_url;
 const audioSrc=audioSigned?.data?.signedUrl||lesson.audio_url;
 const pdfSrc=pdfSigned?.data?.signedUrl||lesson.pdf_url||lesson.file_url;
 const videoEmbed=videoSrc?youtubeEmbed(videoSrc):null;
 return <main dir="rtl" className="min-h-screen bg-[#f7f6f0]"><header className="border-b bg-white"><div className="container flex h-20 items-center justify-between"><Link href="/" className="text-2xl font-bold text-[#123d2c]">مِداد</Link><Link href="/dashboard" className="text-sm underline">مساحة الطالب</Link></div></header>
 <article className="container max-w-4xl py-10 sm:py-12"><p className="text-sm text-amber-700">{moduleData?.courses?.title||"الدورة"} · {moduleData?.title}</p><h1 className="mt-3 text-3xl font-bold text-[#173d32]">{lesson.title}</h1>{lesson.description&&<p className="mt-3 leading-8 text-stone-500">{lesson.description}</p>}
 {videoSrc&&<section className="mt-8 overflow-hidden rounded-3xl bg-black shadow-sm">{isVideoFile(videoSrc)?<video src={videoSrc} controls playsInline className="aspect-video w-full"/>:<div className="aspect-video"><iframe src={videoEmbed||videoSrc} title={lesson.title} className="h-full w-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen/></div>}</section>}
 {audioSrc&&<section className="mt-5 rounded-2xl border border-[#e4e9e1] bg-white p-5"><div className="mb-3 flex items-center gap-2 font-bold text-[#1d6b5c]"><Headphones size={19}/> التسجيل الصوتي</div><audio src={audioSrc} controls className="w-full"/></section>}
 <section className="mt-6 rounded-3xl border border-[#e8e4d8] bg-white p-6 sm:p-7"><div className="mb-4 flex items-center gap-2 font-bold text-[#1d6b5c]"><PlayCircle/> محتوى الدرس</div><div className="whitespace-pre-wrap leading-9 text-stone-700">{lesson.content||"لم يُضف نص لهذا الدرس."}</div>
 {pdfSrc&&<div className="mt-7 border-t border-stone-100 pt-5"><div className="mb-3 flex items-center gap-2 font-bold text-[#92743d]"><FileText size={18}/> ملف PDF — قراءة داخل الموقع</div><iframe src={pdfSrc} title={"ملف الدرس: "+lesson.title} className="h-[75vh] min-h-[520px] w-full rounded-xl border border-stone-200 bg-stone-50"/></div>}
 {lesson.lesson_resources?.length>0&&<div className="mt-7 border-t border-stone-100 pt-5"><h3 className="font-bold text-[#1d6b5c]">مصادر ومواد إضافية للدرس</h3><div className="mt-3 grid gap-2 sm:grid-cols-2">{lesson.lesson_resources.sort((a:any,b:any)=>a.sort_order-b.sort_order).map((r:any)=><a key={r.id} href={r.url} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-xl border border-stone-200 bg-white p-4 text-sm font-bold"><span>{r.title}</span><span className="text-[10px] font-normal text-stone-500">{r.provider==="youtube"?"يوتيوب":r.provider==="telegram"?"تيليجرام":r.provider==="soundcloud"?"ساوندكلاود":r.provider==="file"?"ملف":"موقع خارجي"}</span></a>)}</div></div>}</section>
 {canTrack?<form action={async()=>{"use server";await completeLesson(lessonId)}} className="mt-7"><button disabled={!!done} className="flex items-center gap-2 rounded-full bg-[#1d7464] px-7 py-3 font-bold text-white disabled:bg-stone-400">{done?<><CheckCircle2 size={18}/> أُنجز هذا الدرس</>:"تحديد الدرس مكتمل"}</button></form>:enrollment?.status==="completed"?<p className="mt-7 text-sm text-stone-500">أُغلِق سجل الإنجاز بعد إتمام الدورة؛ يمكنك العودة إلى الدرس للمراجعة.</p>:<p className="mt-7 text-sm text-stone-500">سجّل في الدورة لتسجيل إنجاز الدرس.</p>}
 </article></main>;
}
