import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import PrintButton from "./print-button";
import QRCode from "qrcode";
import {headers} from "next/headers";
type NameLayout={x:number;y:number;fontSize:number;color:string;fontFamily:string;align:"right"|"center"|"left";bold:boolean};
const DEFAULT_NAME:NameLayout={x:50,y:52,fontSize:30,color:"#173f2d",fontFamily:"Arial",align:"center",bold:true};
export default async function CertificatePage({params}:{params:Promise<{id:string}>}){
 const {id}=await params;const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)redirect("/login");
 const {data:c}=await db.from("certificates").select("id,user_id,student_id,template_id,issue_type,certificate_number,verification_token,issued_at,revoked_at,pdf_path,metadata,profiles!certificates_student_id_fkey(full_name),courses(title),initiatives(title)").eq("id",id).maybeSingle();
 if(!c)notFound();const {data:p}=await db.from("profiles").select("role").eq("id",user.id).single();
 if(c.user_id!==user.id&&c.student_id!==user.id&&p?.role!=="admin")redirect("/dashboard");
 let template:any=null;
 if(c.template_id){const {data}=await db.from("certificate_templates").select("title,background_path,layout").eq("id",c.template_id).maybeSingle();template=data;}
 const snapshot=(c.metadata as any)?.template_snapshot;if(!template&&snapshot)template=snapshot;
 const studentName=(c.profiles as any)?.full_name||"الطالب";const courseTitle=(c.courses as any)?.title||(c.initiatives as any)?.title||"برنامج تعليمي";const issueDate=new Intl.DateTimeFormat("ar-QA",{dateStyle:"long",timeZone:"Asia/Qatar"}).format(new Date(c.issued_at));
 const raw=(template?.layout as any)||{};const oldStudent=Array.isArray(raw.fields)?raw.fields.find((f:any)=>f.key==="student"):null;
 const name:NameLayout=raw.name?{...DEFAULT_NAME,...raw.name}:oldStudent?{...DEFAULT_NAME,x:Number(oldStudent.x)||50,y:Number(oldStudent.y)||52,fontSize:Number(oldStudent.fontSize)||30,color:oldStudent.color||DEFAULT_NAME.color,fontFamily:"Arial",align:oldStudent.align||"center",bold:oldStudent.bold===true}:DEFAULT_NAME;
 const fieldStyle=(key:string,fallback:any)=>{const fields=raw.fields;const item=Array.isArray(fields)?fields.find((x:any)=>x.key===key):fields?.[key];return {...fallback,...(item||{})};};
 const courseField=fieldStyle("course",{x:50,y:68,fontSize:21,color:"#173f2d",fontFamily:"Arial",align:"center",bold:true});
 const numberField=fieldStyle("number",{x:50,y:91,fontSize:11,color:"#4b5d50",fontFamily:"Arial",align:"center",bold:false});
 const dateField=fieldStyle("date",{x:50,y:85,fontSize:13,color:"#4b5d50",fontFamily:"Arial",align:"center",bold:false});
 const fieldCss=(field:any)=>({left:Number(field.x??50)+"%",top:Number(field.y??50)+"%",fontSize:"clamp(9px,"+Math.max(9,Number(field.fontSize)||14)+"px,40px)",fontFamily:String(field.fontFamily||"Arial"),color:/^#[0-9a-fA-F]{6}$/.test(String(field.color))?field.color:"#173f2d",textAlign:(["left","right","center"].includes(field.align)?field.align:"center") as "left"|"right"|"center",fontWeight:field.bold?700:400} as React.CSSProperties);
 const backgroundUrl=template?.background_path?db.storage.from("certificate-templates").getPublicUrl(template.background_path).data.publicUrl:"";
 const {data:manualFile}=c.pdf_path?await db.storage.from("manual-certificates").createSignedUrl(c.pdf_path,300,{download:true}):{data:null};
 const valid=!c.revoked_at;const manual=c.issue_type==="manual";
 const requestHeaders=await headers();
 const host=requestHeaders.get("x-forwarded-host")||requestHeaders.get("host");
 const protocol=requestHeaders.get("x-forwarded-proto")||"https";
 const baseUrl=host?`${protocol}://${host}`:(process.env.NEXT_PUBLIC_SITE_URL||"https://medad-platform-ne.vercel.app");
 const verificationUrl=`${baseUrl}/verify/${c.verification_token}`;
 const verificationQr=c.verification_token?await QRCode.toDataURL(verificationUrl,{width:220,margin:1,errorCorrectionLevel:"M"}):null;
 return <main className="certificate-page min-h-screen bg-stone-100 px-4 py-8 print:bg-white print:p-0" style={{printColorAdjust:"exact",WebkitPrintColorAdjust:"exact"} as React.CSSProperties}>
  <div className="mx-auto mb-5 flex max-w-5xl items-center justify-between print:hidden"><Link href="/dashboard" className="text-sm underline">العودة إلى لوحة الطالب</Link>{(!manual||!c.pdf_path)&&<PrintButton/>}</div>
  {manual&&c.pdf_path?<section className="mx-auto max-w-2xl rounded-2xl border border-[#e5dfd1] bg-white p-6 text-center shadow-sm print:hidden"><div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#edf3ed] text-2xl text-[#174832]">PDF</div><h1 className="mt-4 text-xl font-bold text-[#174832]">شهادتك جاهزة للتنزيل</h1><p className="mt-2 text-sm text-stone-600">هذه هي الشهادة التي رفعتها إدارة مِداد، محفوظة كما هي دون أي تعديل.</p>{valid&&manualFile?.signedUrl?<a href={manualFile.signedUrl} download className="mt-5 inline-flex rounded-xl bg-[#174832] px-6 py-3 font-bold text-white">تنزيل الشهادة PDF</a>:<p className="mt-4 text-sm text-red-700">لم يُرفق ملف PDF بهذه الشهادة.</p>}{verificationQr&&<div className="mt-6 border-t border-stone-100 pt-5"><p className="text-sm font-bold text-[#174832]">التحقق من صحة الشهادة</p><img src={verificationQr} alt="رمز QR للتحقق من الشهادة" className="mx-auto mt-3 h-36 w-36" /><a href={verificationUrl} className="text-xs text-[#315b41] underline">فتح صفحة التحقق</a><p className="mt-1 text-xs text-stone-500">ملف PDF الأصلي لم يُعدّل؛ رمز التحقق متاح هنا بصورة مستقلة.</p></div>}</section>:<article className="certificate-sheet relative isolate mx-auto aspect-[1.414/1] w-full max-w-5xl overflow-hidden bg-white shadow-xl print:aspect-auto print:max-w-none print:shadow-none" style={{position:"relative"}}>
   {backgroundUrl&&<img src={backgroundUrl} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-fill" style={{zIndex:0}}/>}
   {verificationQr&&<div className="absolute bottom-3 right-3 z-20 rounded-lg bg-white/95 p-1.5 text-center shadow print:bottom-2 print:right-2"><img src={verificationQr} alt="امسح للتحقق من صحة الشهادة" className="h-20 w-20 print:h-20 print:w-20"/><span className="block text-[7px] font-bold text-[#173f2d]">تحقق من الشهادة</span></div>}
   {backgroundUrl&&<div className="absolute z-10 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap px-2" style={{left:name.x+"%",top:name.y+"%",fontSize:`clamp(10px,${name.fontSize}px,72px)`,fontFamily:name.fontFamily,color:/^#[0-9a-fA-F]{6}$/.test(name.color)?name.color:"#173f2d",textAlign:name.align,fontWeight:name.bold?700:400}}>{studentName}</div>}
   {backgroundUrl&&<><div className="absolute z-10 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap px-2" style={fieldCss(courseField)}>{courseTitle}</div><div className="absolute z-10 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap px-2" style={fieldCss(dateField)}>{issueDate}</div><div className="absolute z-10 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap px-2" style={fieldCss(numberField)}>رقم الشهادة: {c.certificate_number}</div></>}
   {!backgroundUrl&&<div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-8 py-10 text-center"><p className="text-sm font-bold tracking-widest text-amber-800">مِنصَّة مِداد التعليمية</p><h1 className="mt-5 text-4xl font-extrabold text-[#174832]">شهادة إتمام</h1><p className="mt-6 text-lg text-stone-600">تُشهد منصة مِداد بأن</p><h2 className="mt-3 text-3xl font-bold text-[#173f2d]">{studentName}</h2><p className="mt-5 text-base text-stone-600">قد أتمّ متطلبات الدورة التعليمية</p><h3 className="mt-2 text-2xl font-bold text-amber-800">{courseTitle}</h3><p className="mt-5 text-sm text-stone-600">{issueDate}</p><p className="mt-2 text-xs text-stone-500">رقم الشهادة: {c.certificate_number}</p></div>}
   {!valid&&<p className="absolute bottom-3 left-1/2 z-20 -translate-x-1/2 -translate-y-1/2 rounded bg-white/90 px-4 py-2 text-sm font-bold text-red-700">هذه الشهادة ملغاة</p>}
  </article>}
  {!valid&&manual&&<p className="mx-auto mt-4 max-w-2xl text-center text-sm font-bold text-red-700">هذه الشهادة ملغاة.</p>}
  <p className="mx-auto mt-4 max-w-5xl text-center text-xs text-stone-500 print:hidden">{template?.title?("القالب المعتمد: "+template.title+" · "):""}{manual?"ملف PDF الأصلي دون تعديل.":"يمكن حفظ الشهادة بصيغة PDF، ويتضمن رمز QR رابط التحقق من صحتها."}</p>
 </main>;
}
