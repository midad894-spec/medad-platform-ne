import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";

export const STAFF_PERMISSION_OPTIONS = [
 {key:"manage_students",label:"إدارة الطلاب",group:"شؤون الطلاب"},
 {key:"manage_enrollments",label:"إدارة التسجيلات",group:"شؤون الطلاب"},
 {key:"manage_certificates",label:"إدارة الشهادات",group:"التعليم"},
 {key:"manage_courses",label:"إدارة الدورات ومحتواها",group:"التعليم"},
 {key:"manage_operations",label:"اللجان والمهام والتقويم والنقاط",group:"التشغيل"},
 {key:"manage_initiatives",label:"إدارة المبادرات",group:"التواصل"},
 {key:"manage_announcements",label:"إدارة الإعلانات",group:"التواصل"},
 {key:"manage_notifications",label:"إرسال الإشعارات",group:"التواصل"},
 {key:"manage_support",label:"الدعم ورسائل التواصل",group:"التواصل"},
 {key:"manage_reviews",label:"آراء المستخدمين",group:"التواصل"},
 {key:"manage_homepage",label:"إدارة الصفحة الرئيسية",group:"إدارة المنصة"},
 {key:"manage_dashboard_layout",label:"ترتيب لوحة الطالب",group:"إدارة المنصة"},
 {key:"view_course_progress",label:"متابعة إنجاز الطلاب في الدورات",group:"التعليم"},
 {key:"view_reports",label:"عرض التقارير وتصديرها",group:"التقارير"}
] as const;
export type StaffPermission = typeof STAFF_PERMISSION_OPTIONS[number]["key"];

export async function getStaffAccess(){
 const db=await createClient();
 const {data:{user}}=await db.auth.getUser();
 if(!user)return {db,user:null,isAdmin:false,permissions:[] as string[]};
 const {data:profile}=await db.from("profiles").select("role").eq("id",user.id).maybeSingle();
 if(profile?.role==="admin")return {db,user,isAdmin:true,permissions:STAFF_PERMISSION_OPTIONS.map(x=>x.key) as string[]};
 const {data}=await db.from("staff_permissions").select("permission_key").eq("user_id",user.id);
 return {db,user,isAdmin:false,permissions:(data||[]).map(x=>x.permission_key)};
}
export async function requireStaffPermission(permission:StaffPermission){
 const db=await createClient();
 const {data:{user}}=await db.auth.getUser();
 if(!user)redirect("/login");
 const {data:profile}=await db.from("profiles").select("role").eq("id",user.id).maybeSingle();
 if(profile?.role==="admin")return {db,user};
 const {data:grant}=await db.from("staff_permissions").select("id").eq("user_id",user.id).eq("permission_key",permission).maybeSingle();
 if(!grant)redirect("/dashboard");
 return {db,user};
}
export async function requireRootAdmin(){
 const db=await createClient();
 const {data:{user}}=await db.auth.getUser();
 if(!user)redirect("/login");
 const {data:profile}=await db.from("profiles").select("role").eq("id",user.id).maybeSingle();
 if(profile?.role!=="admin")redirect("/dashboard");
 return {db,user};
}
export async function userCanAccess(db:Awaited<ReturnType<typeof createClient>>,userId:string,permission:StaffPermission){
 const {data:profile}=await db.from("profiles").select("role").eq("id",userId).maybeSingle();
 if(profile?.role==="admin")return true;
 const {data:grant,error}=await db.from("staff_permissions").select("id").eq("user_id",userId).eq("permission_key",permission).maybeSingle();
 return !error&&!!grant;
}
