"use server";

import {revalidatePath} from "next/cache";
import {requireStaffPermission} from "@/lib/admin-access";
import {STUDENT_DASHBOARD_SECTIONS} from "@/lib/student-dashboard-sections";

const keys=STUDENT_DASHBOARD_SECTIONS.map(section=>section.key);
export async function saveStudentDashboardOrder(form:FormData){
 const {db}=await requireStaffPermission("manage_dashboard_layout");
 const values=keys.map(key=>Number(form.get(key)));
 if(values.some(value=>!Number.isInteger(value)||value<1||value>keys.length)||new Set(values).size!==keys.length)throw new Error(`يجب اختيار ترتيب مختلف من 1 إلى ${keys.length} لكل قسم.`);
 const section_order=[...keys].sort((a,b)=>values[keys.indexOf(a)]-values[keys.indexOf(b)]);
 const hidden_sections=keys.filter(key=>form.get("visible_"+key)!=="on");
 const {error}=await db.from("student_dashboard_settings").upsert({id:true,section_order,hidden_sections,points_visible:!hidden_sections.includes("points"),updated_at:new Date().toISOString()},{onConflict:"id"});
 if(error)throw new Error("تعذّر حفظ ترتيب لوحة الطالب: "+error.message);
 revalidatePath("/admin/dashboard-layout");revalidatePath("/dashboard");
}
