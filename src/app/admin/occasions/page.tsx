import AdminFrame from "@/components/admin-frame";
import {requireRootAdmin} from "@/lib/admin-access";
import {setActiveOccasion} from "./actions";
import {MoonStar,Star,Sparkles,Power,CheckCircle2} from "lucide-react";
const options=[
 {id:"ramadan",title:"زينة رمضان",desc:"فوانيس مضيئة، وهلال، وعبارة رمضان كريم بلمسات ذهبية هادئة.",icon:MoonStar,tag:"رمضان كريم"},
 {id:"eid_fitr",title:"زينة عيد الفطر",desc:"زخارف العيد وعبارة عيد فطر مبارك مع تهنئة رقيقة.",icon:Sparkles,tag:"عيد فطر مبارك"},
 {id:"eid_adha",title:"زينة عيد الأضحى",desc:"زخارف إيمانية راقية وعبارة عيد أضحى مبارك.",icon:Star,tag:"عيد أضحى مبارك"}
] as const;
export default async function FaithOccasionsAdmin(){
 const {db}=await requireRootAdmin();
 const {data}=await db.from("platform_occasion_settings").select("active_occasion,updated_at").eq("id",true).maybeSingle();
 const active=data?.active_occasion||"none";
 return <AdminFrame title="المناسبات الإيمانية" description="اختر المناسبة التي تظهر زينتها في جميع صفحات منصة مِداد.">
  <section className="admin-panel">
   <div className="admin-panel-heading"><div><span className="section-eyebrow">مواسم الخير</span><h2>زينة المنصة</h2><p className="admin-panel-desc">يمكن تفعيل مناسبة واحدة في كل مرة. يظهر التغيير مباشرة لجميع الزوار والمستخدمين، ويمكنك إيقاف الزينة متى شئت.</p></div><span className="admin-panel-icon"><Sparkles size={20}/></span></div>
   <div className="occasion-admin-grid">{options.map(item=>{const Icon=item.icon;const selected=active===item.id;return <article key={item.id} className={"occasion-admin-card"+(selected?" selected":"")}><div className="occasion-admin-card-icon"><Icon size={25}/></div><div className="occasion-admin-card-body"><h3>{item.title}</h3><p>{item.desc}</p><span>{item.tag}</span></div><form action={async()=>{"use server";await setActiveOccasion(item.id)}}><button className={selected?"occasion-admin-active":"occasion-admin-enable"}>{selected?<><CheckCircle2 size={15}/> مفعّلة الآن</>: "تفعيل الزينة"}</button></form></article>})}</div>
   <div className="occasion-admin-stop"><div><b>إيقاف زينة المناسبات</b><small>إخفاء الزخارف والعبارات من المنصة مع الاحتفاظ بإعداداتك السابقة.</small></div><form action={async()=>{"use server";await setActiveOccasion("none")}}><button disabled={active==="none"}><Power size={15}/> إيقاف الزينة</button></form></div>
   <p className="mt-4 text-[11px] leading-6 text-stone-500">الزينة تجميلية فقط، ولا تغيّر محتوى الدورات أو المبادرات أو حسابات المستخدمين. ولا تُرسل إشعارات أو رسائل تلقائية.</p>
  </section>
 </AdminFrame>;
}
