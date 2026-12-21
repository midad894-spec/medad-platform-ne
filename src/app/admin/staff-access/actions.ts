"use server";
import {revalidatePath} from "next/cache";
import {requireRootAdmin} from "@/lib/admin-access";

export async function saveStaffPermissions(form:FormData){
 const {db}=await requireRootAdmin();
 const targetUser=String(form.get("user_id")||"");
 const selected=form.getAll("permission_keys").map(String);
 const allowed=new Set(["manage_students","manage_enrollments","manage_certificates","manage_courses","manage_operations","manage_initiatives","manage_announcements","manage_notifications","manage_support","manage_reviews","manage_homepage","manage_dashboard_layout","view_course_progress","view_reports"]);
 if(!targetUser||selected.some(key=>!allowed.has(key)))throw new Error("بيانات الصلاحيات غير صالحة.");
 const {error}=await db.rpc("set_staff_permissions",{target_user:targetUser,permission_keys:[...new Set(selected)]});
 if(error)throw new Error("تعذر حفظ الصلاحيات: "+error.message);
 revalidatePath("/admin/staff-access");
 revalidatePath("/admin");
 revalidatePath("/admin/homepage");
}
