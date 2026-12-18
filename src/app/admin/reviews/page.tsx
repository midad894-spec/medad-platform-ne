import AdminFrame from "@/components/admin-frame";
import {requireStaffPermission} from "@/lib/admin-access";
import {createReview,updateReview,setReviewPublished,deleteReview,updateReviewSectionSettings} from "./actions";
import {MessageCircle,Star,Trash2,Eye,EyeOff} from "lucide-react";

export default async function ReviewsAdmin(){
 const {db}=await requireStaffPermission("manage_reviews");
 const [{data:settings},{data:reviews,error}]=await Promise.all([db.from("user_reviews_settings").select("*").eq("id",true).maybeSingle(),db.from("user_reviews").select("id,display_name,affiliation,content,is_published,sort_order,created_at").order("sort_order",{ascending:true}).order("created_at",{ascending:false})]);
 if(error)throw new Error("تعذّر تحميل آراء المستخدمين: "+error.message);
 const published=(reviews||[]).filter(x=>x.is_published).length;
 return <AdminFrame title="آراء المستخدمين" description="أضف كلمات روّاد مِداد، وراجعها قبل نشرها في الشريط المتحرك بالموقع.">
  <div className="admin-stat-grid">
   <article className="admin-stat-card"><span className="admin-stat-icon"><MessageCircle size={20}/></span><div><small>كل الآراء</small><b>{reviews?.length||0}</b><span>في سجل الآراء</span></div></article>
   <article className="admin-stat-card"><span className="admin-stat-icon"><Eye size={20}/></span><div><small>منشورة</small><b>{published}</b><span>تظهر في الموقع</span></div></article>
   <article className="admin-stat-card"><span className="admin-stat-icon"><EyeOff size={20}/></span><div><small>مسودات</small><b>{(reviews?.length||0)-published}</b><span>لا تظهر للزوار</span></div></article>
  </div>
  <section className="admin-panel mt-4">
   <div className="admin-panel-heading"><div><span className="section-eyebrow">إضافة شهادة تجربة</span><h2>إضافة رأي جديد</h2></div><span className="admin-panel-icon"><MessageCircle size={20}/></span></div>
   <form action={createReview} className="admin-course-form">
    <label>اسم صاحب الرأي<input name="display_name" required minLength={2} maxLength={100} placeholder="الاسم الظاهر"/></label>
    <label>صفة أو تعريف مختصر<input name="affiliation" maxLength={120} placeholder="طالب / مشارك في دورة ..."/></label>
    <label className="wide">نص الرأي<textarea name="content" required minLength={5} maxLength={1200} rows={8} className="review-text-editor" placeholder="اكتب الرأي كما تريد ظهوره في الشريط..."/></label>
    <label>ترتيب الظهور<input name="sort_order" type="number" defaultValue="0"/></label>
    <label className="admin-check"><input type="checkbox" name="is_published"/> نشره مباشرة في الموقع</label>
    <button type="submit">حفظ الرأي</button>
   </form>
  </section>
  <section className="admin-panel mt-4">
   <div className="admin-panel-heading"><div><span className="section-eyebrow">مراجعة المحتوى</span><h2>الآراء المسجلة</h2></div><span className="admin-status published">{reviews?.length||0} رأيًا</span></div>
   {reviews?.length?reviews.map(review=><article key={review.id} className="admin-review-row">
    <div className="admin-review-meta"><span className="admin-review-avatar">{review.display_name.slice(0,1)}</span><div><b>{review.display_name}</b><small>{review.affiliation||"دون تعريف"} · ترتيب العرض: {review.sort_order}</small></div><span className={review.is_published?"admin-status published":"admin-status draft"}>{review.is_published?"منشور":"مسودة"}</span></div>
    <form action={updateReview.bind(null,review.id)} className="admin-course-form admin-review-form">
     <label>الاسم<input name="display_name" defaultValue={review.display_name} required minLength={2} maxLength={100}/></label>
     <label>التعريف<input name="affiliation" defaultValue={review.affiliation||""} maxLength={120}/></label>
     <label className="wide">نص الرأي<textarea name="content" defaultValue={review.content} required minLength={5} maxLength={1200} rows={7} className="review-text-editor"/></label>
     <label>ترتيب العرض<input name="sort_order" type="number" defaultValue={review.sort_order}/></label>
     <button type="submit">حفظ التعديلات</button>
    </form>
    <div className="admin-review-actions">
     <form action={async()=>{"use server";await setReviewPublished(review.id,!review.is_published)}}><button className="admin-toggle-button">{review.is_published?"إخفاء من الموقع":"نشر في الموقع"}</button></form>
     <form action={async()=>{"use server";await deleteReview(review.id)}}><button className="admin-danger-button"><Trash2 size={14}/> حذف الرأي</button></form>
    </div>
   </article>):<div className="admin-empty"><Star size={26}/><b>لا توجد آراء بعد</b><p>أضف أول رأي، ثم انشره ليظهر في شريط آراء المستخدمين.</p></div>}
  </section>
 </AdminFrame>;
}
