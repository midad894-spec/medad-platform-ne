"use server";

import {revalidatePath} from "next/cache";
import {requireStaffPermission} from "@/lib/admin-access";

const keys=["welcome","stats","quick_actions","today_schedule","initiatives","calendar","reviews","activities","admin_leaderboard","points","tasks_projects","announcements","courses_certificates"];
export async function saveStudentDashboardOrder(form:FormData){
 const {db}=await requireStaffPermission("manage_dashboard_layout");
 const values=keys.map(key=>Number(form.get(key)));
 if(values.some(value=>!Number.isInteger(value)||value<1||value>keys.length)||new Set(values).size!==keys.length)throw new Error("يجب اختيار ترتيب مختلف من 1 إلى 13 لكل قسم.");
 const section_order=[...keys].sort((a,b)=>values[keys.indexOf(a)]-values[keys.indexOf(b)]);
 const {error}=await db.from("student_dashboard_settings").upsert({id:true,section_order,points_visible:form.get("points_visible")==="on",updated_at:new Date().toISOString()},{onConflict:"id"});
 if(error)throw new Error("تعذّر حفظ ترتيب لوحة الطالب: "+error.message);
 revalidatePath("/admin/dashboard-layout");revalidatePath("/dashboard");
}
