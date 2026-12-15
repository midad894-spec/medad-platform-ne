import Link from "next/link";
import {ReactNode} from "react";
import {ArrowLeft,Award,BookOpen,GraduationCap,LayoutDashboard,Users,CalendarDays,Megaphone,ClipboardList,HelpCircle,Bell,FileSpreadsheet,ShieldCheck} from "lucide-react";
import {getStaffAccess} from "@/lib/admin-access";
import AdminNavigation from "./admin-navigation";
export default async function AdminFrame({title,description,children}:{title:string;description:string;children:ReactNode}){
 const access=await getStaffAccess();
 const nav=[
  {href:"/admin",label:"نظرة عامة",icon:"LayoutDashboard",permission:"admin_only"},
  {href:"/admin/students",label:"الطلاب",icon:"Users",permission:"manage_students"},
  {href:"/admin/enrollments",label:"التسجيلات",icon:"GraduationCap",permission:"manage_enrollments"},
  {href:"/admin/certificates",label:"الشهادات",icon:"Award",permission:"manage_certificates"},
  {href:"/admin/courses",label:"إدارة الدورات",icon:"BookOpen",permission:"manage_courses"},
  {href:"/admin/exams",label:"الاختبارات والنتائج",icon:"ClipboardList",permission:"manage_courses"},
  {href:"/admin/operations",label:"اللجان والمهام والتقويم",icon:"ClipboardList",permission:"manage_operations"},
  {href:"/admin/support",label:"الدعم والتواصل",icon:"HelpCircle",permission:"manage_support"},
  {href:"/admin/initiatives",label:"المبادرات والأنشطة",icon:"CalendarDays",permission:"manage_initiatives"},
  {href:"/admin/announcements",label:"الإعلانات والتنويهات",icon:"Megaphone",permission:"manage_announcements"},
  {href:"/admin/notifications",label:"مركز الإشعارات",icon:"Bell",permission:"manage_notifications"},
  {href:"/admin/reports",label:"التقارير والتصدير",icon:"FileSpreadsheet",permission:"view_reports"}
 ];
 const visible=nav.filter(item=>item.permission==="admin_only"?access.isAdmin:access.isAdmin||access.permissions.includes(item.permission));
 return <main className="admin-shell min-h-screen"><header className="admin-topbar"><div className="container flex h-[76px] items-center justify-between"><Link href="/" className="brand-lockup"><span className="brand-mark"><BookOpen size={23}/></span><span><b>مِداد</b><small>إدارة المنصة</small></span></Link><Link href="/" className="admin-view-site">عرض الموقع <ArrowLeft size={15}/></Link></div></header><div className="container admin-layout"><aside className="admin-sidebar"><div className="sidebar-label">مساحة الإدارة</div><AdminNavigation items={visible.map(item=>({href:item.href,label:item.label,icon:item.icon}))}/>{access.isAdmin&&<><div className="sidebar-divider"/><div className="sidebar-label">إدارة الصلاحيات</div><Link href="/admin/staff-access" className="admin-nav-link"><ShieldCheck size={18}/>صلاحيات المشرفين</Link></>}<div className="sidebar-divider"/><div className="sidebar-label">إدارة المحتوى</div><Link href="/courses" className="admin-nav-link"><BookOpen size={18}/>معاينة الدورات</Link></aside><div className="admin-main"><div className="admin-page-heading"><div><div className="section-eyebrow">مِداد | مَسَاحَةُ الْإِدَارَة</div><h1>{title}</h1><p>{description}</p></div></div><div className="admin-subpage-content">{children}</div></div></div></main>;
}
