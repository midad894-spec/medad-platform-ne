import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import QRCode from "qrcode";
import {createClient} from "@/lib/supabase/server";
import PrintButton from "./print-button";

type CertificateField={key:string;x:number;y:number;fontSize:number;color:string;align:"right"|"center"|"left";bold:boolean};
export default async function CertificatePage({params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 const db=await createClient();
 const {data:{user}}=await db.auth.getUser();
 if(!user)redirect("/login");
 const {data:c}=await db.from("certificates").select("id,user_id,student_id,template_id,certificate_number,verification_token,issued_at,revoked_at,profiles!certificates_student_id_fkey(full_name),courses(title)").eq("id",id).maybeSingle();
 if(!c)notFound();
 const {data:p}=await db.from("profiles").select("role").eq("id",user.id).single();
 if(c.user_id!==user.id&&c.student_id!==user.id&&p?.role!=="admin")redirect("/dashboard");
 const {data:template}=c.template_id?await db.from("certificate_templates").select("title,background_path,layout").eq("id",c.template_id).maybeSingle():{data:null};
 const base=process.env.NEXT_PUBLIC_SITE_URL||"http://localhost:3000";
 const verify=base+"/verify/"+c.verification_token;
 const qr=await QRCode.toDataURL(verify,{width:240,margin:1,color:{dark:"#123D2C",light:"#FFFFFF"}});
 const valid=!c.revoked_at;
 const studentName=(c.profiles as any)?.full_name||"الطالب";
 const courseTitle=(c.courses as any)?.title||"دورة تعليمية";
 const backgroundUrl=template?.background_path?db.storage.from("certificate-templates").getPublicUrl(template.background_path).data.publicUrl:"";
 const rawFields=(template?.layout as any)?.fields;
 const fields:CertificateField[]=Array.isArray(rawFields)?rawFields.filter((f:any)=>f&&typeof f.key==="string"&&Number.isFinite(Number(f.x))&&Number.isFinite(Number(f.y))):[];
 const values:Record<string,string>={brand:"مِنصَّة مِداد التعليمية",heading:"شهادة إتمام",intro:"تُشهد منصة مِداد بأن",student:studentName,courseIntro:"قد أتمّ متطلبات الدورة التعليمية",course:courseTitle,date:new Date(c.issued_at).toLocaleDateString("ar"),serial:c.certificate_number,signature:"إدارة مِداد"};
 return <main className="min-h-screen bg-stone-100 px-4 py-10 print:bg-white print:p-0">
  <div className="mx-auto mb-5 flex max-w-5xl items-center justify-between print:hidden"><Link href="/dashboard" className="text-sm underline">العودة</Link><PrintButton/></div>
  <article className="relative mx-auto aspect-[1.414/1] w-full max-w-5xl overflow-hidden border-[10px] border-double border-medad-gold bg-[#fffdf7] shadow-xl print:aspect-auto print:min-h-[190mm] print:max-w-none print:shadow-none" style={backgroundUrl?{backgroundImage:`url("${backgroundUrl}")`,backgroundSize:"100% 100%",backgroundPosition:"center"}:undefined}>
   {fields.length>0?<>
    <div className="pointer-events-none absolute inset-[2%] border border-medad-gold/50"/>
    {fields.map((field,index)=>{
     const style={position:"absolute" as const,left:`${Math.max(0,Math.min(100,Number(field.x)))}%`,top:`${Math.max(0,Math.min(100,Number(field.y)))}%`,transform:"translate(-50%,-50%)",fontSize:`clamp(8px,${Number(field.fontSize)||14}px,42px)`,color:/^#[0-9a-fA-F]{6}$/.test(field.color)?field.color:"#174832",textAlign:field.align||"center" as const,fontWeight:field.bold?800:500,maxWidth:"46%",lineHeight:1.35};
     if(field.key==="qr")return <div key={index} className="absolute z-10 flex flex-col items-center gap-1" style={{...style,fontSize:10}}><img src={qr} alt="رمز التحقق" style={{width:`${Math.max(48,Math.min(120,(Number(field.fontSize)||27)*3))}px`,height:`${Math.max(48,Math.min(120,(Number(field.fontSize)||27)*3))}px`}}/><small>امسح للتحقق</small></div>;
     return <div key={index} className="absolute z-10 px-1 text-center" style={style}>{values[field.key]||""}</div>;
    })}
   </>:<>
    <div className="absolute inset-4 border border-medad-gold/50"/>
    <div className="relative flex h-full min-h-[480px] flex-col items-center justify-center px-6 py-10 text-center sm:px-10 sm:py-14">
     <p className="text-xs font-bold tracking-widest text-amber-800 sm:text-sm">مِنصَّة مِداد التعليمية</p>
     <h1 className="mt-5 text-3xl font-bold text-medad-green sm:mt-7 sm:text-5xl">شهادة إتمام</h1>
     <div className="gold-line mt-5 w-40"/>
     <p className="mt-6 text-sm text-stone-600 sm:mt-8 sm:text-lg">تُشهد منصة مِداد بأن</p>
     <h2 className="mt-3 text-2xl font-bold text-medad-deep sm:mt-4 sm:text-4xl">{studentName}</h2>
     <p className="mt-5 text-sm text-stone-600 sm:mt-7 sm:text-lg">قد أتمّ متطلبات الدورة التعليمية</p>
     <h3 className="mt-2 text-xl font-bold text-amber-800 sm:mt-3 sm:text-3xl">{courseTitle}</h3>
     <p className="mt-5 text-xs text-stone-600 sm:mt-7 sm:text-base">وذلك تقديرًا لجهده ومثابرته، سائلين الله له علمًا نافعًا وعملًا متقبلًا.</p>
     <div className="mt-7 flex w-full items-end justify-between gap-3 sm:mt-10">
      <div className="text-right text-[10px] text-stone-600 sm:text-sm"><p>رقم الشهادة</p><b className="mt-1 block text-medad-green">{c.certificate_number}</b><p className="mt-2 sm:mt-3">تاريخ الإصدار</p><b className="mt-1 block">{new Date(c.issued_at).toLocaleDateString("ar")}</b></div>
      <div className="text-center"><img src={qr} alt="QR للتحقق" className="h-16 w-16 sm:h-28 sm:w-28"/><small className="text-[9px] text-stone-500 sm:text-xs">امسح للتحقق</small></div>
      <div className="text-center text-[10px] text-stone-600 sm:text-sm"><p>إدارة مِداد</p><p className="mt-2 font-bold text-medad-green">مِداد — يسري بنور اليقين</p></div>
     </div>
    </div>
   </>}
   {!valid&&<p className="absolute bottom-3 left-1/2 z-20 -translate-x-1/2 rounded bg-white/90 px-4 py-2 text-sm font-bold text-red-700">هذه الشهادة ملغاة</p>}
  </article>
  <p className="mx-auto mt-4 max-w-5xl text-center text-xs text-stone-500 print:hidden">{template?.title?("القالب المعتمد: "+template.title+" · "):""}يمكن حفظ الشهادة بصيغة PDF من نافذة الطباعة.</p>
 </main>;
}
