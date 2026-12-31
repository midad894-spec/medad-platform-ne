"use client";

import Link from "next/link";
import {usePathname} from "next/navigation";
import {Award,BookOpen,GraduationCap,LayoutDashboard,Users,CalendarDays,Megaphone,ClipboardList,HelpCircle,Bell,FileSpreadsheet,ShieldCheck,ClipboardCheck,MessageCircle,Settings2,PanelsTopLeft,CalendarHeart} from "lucide-react";

type Item={href:string;label:string;permission?:string;icon:any};
export default function AdminNavigation({isAdmin,permissions}:{isAdmin:boolean;permissions:string[]}){
 const pathname=usePathname();
 const items:Item[]=[
  {href:"/admin/students",label:"الطلاب",icon:Users,permission:"manage_students"},
  {href:"/admin/enrollments",label:"التسجيلات",icon:GraduationCap,permission:"manage_enrollments"},
  {href:"/admin/certificates",label:"الشهادات",icon:Award,permission:"manage_certificates"},
  {href:"/admin/courses",label:"الدورات",icon:BookOpen,permission:"manage_courses"},
  {href:"/admin/course-progress",label:"متابعة إنجاز الطلاب",icon:Users,permission:"view_course_progress"},
  {href:"/admin/quizzes",label:"الاختبارات",icon:ClipboardCheck,permission:"manage_courses"},
  {href:"/admin/operations",label:"اللجان والمهام والتقويم",icon:ClipboardList,permission:"manage_operations"},
  {href:"/admin/activities",label:"مساحة الأنشطة",icon:CalendarDays,permission:"manage_operations"},
  {href:"/admin/support",label:"الدعم والتواصل",icon:HelpCircle,permission:"manage_support"},
  {href:"/admin/reviews",label:"آراء المستخدمين",icon:MessageCircle,permission:"manage_reviews"},
  {href:"/admin/initiatives",label:"المبادرات والأنشطة",icon:CalendarDays,permission:"manage_initiatives"},
  {href:"/admin/announcements",label:"الإعلانات والتنويهات",icon:Megaphone,permission:"manage_announcements"},
  {href:"/admin/notifications",label:"مركز الإشعارات",icon:Bell,permission:"manage_notifications"},
  {href:"/admin/reports",label:"التقارير والتصدير",icon:FileSpreadsheet,permission:"view_reports"}
 ];
 const visible=items.filter(item=>isAdmin||permissions.includes(item.permission||""));
 const active=(href:string)=>href==="/admin"?pathname==="/admin":pathname===href||pathname.startsWith(href+"/");
 return <aside className="admin-sidebar" aria-label="قائمة الإدارة">
  <div className="sidebar-label">مساحة الإدارة</div>
  {isAdmin&&<Link href="/admin" aria-current={active("/admin")?"page":undefined} className={"admin-nav-link"+(active("/admin")?" active":"")}><LayoutDashboard size={18}/>الرئيسية{active("/admin")&&<span/>}</Link>}
  {visible.map(item=>{const Icon=item.icon;const selected=active(item.href);return <Link key={item.href} href={item.href} aria-current={selected?"page":undefined} className={"admin-nav-link"+(selected?" active":"")}><Icon size={18}/>{item.label}{selected&&<span/>}</Link>})}
  {isAdmin&&<Link href="/admin/occasions" aria-current={active("/admin/occasions")?"page":undefined} className={"admin-nav-link"+(active("/admin/occasions")?" active":"")}><CalendarHeart size={18}/>المناسبات الإيمانية{active("/admin/occasions")&&<span/>}</Link>}
  {(isAdmin||permissions.includes("manage_homepage"))&&<Link href="/admin/homepage" aria-current={active("/admin/homepage")?"page":undefined} className={"admin-nav-link"+(active("/admin/homepage")?" active":"")}><PanelsTopLeft size={18}/>إدارة الصفحة الرئيسية{active("/admin/homepage")&&<span/>}</Link>}{isAdmin&&<Link href="/admin/registration-fields" aria-current={active("/admin/registration-fields")?"page":undefined} className={"admin-nav-link"+(active("/admin/registration-fields")?" active":"")}><Settings2 size={18}/>بيانات إنشاء الحساب{active("/admin/registration-fields")&&<span/>}</Link>}{(isAdmin||permissions.includes("manage_dashboard_layout"))&&<Link href="/admin/dashboard-layout" aria-current={active("/admin/dashboard-layout")?"page":undefined} className={"admin-nav-link"+(active("/admin/dashboard-layout")?" active":"")}><Settings2 size={18}/>ترتيب لوحة الطالب{active("/admin/dashboard-layout")&&<span/>}</Link>}{isAdmin&&<><div className="sidebar-divider"/><div className="sidebar-label">إدارة الصلاحيات</div><Link href="/admin/staff-access" aria-current={active("/admin/staff-access")?"page":undefined} className={"admin-nav-link"+(active("/admin/staff-access")?" active":"")}><ShieldCheck size={18}/>صلاحيات المشرفين{active("/admin/staff-access")&&<span/>}</Link></>}
  <div className="sidebar-divider"/><div className="sidebar-label">إدارة المحتوى</div><Link href="/courses" className="admin-nav-link"><BookOpen size={18}/>معاينة الدورات</Link>
 </aside>;
}
