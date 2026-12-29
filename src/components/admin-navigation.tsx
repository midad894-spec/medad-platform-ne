"use client";

import Link from "next/link";
import {usePathname} from "next/navigation";
import {Award,BookOpen,GraduationCap,LayoutDashboard,Users,CalendarDays,Megaphone,ClipboardList,HelpCircle,Bell,FileSpreadsheet,ShieldCheck,ClipboardCheck,MessageCircle,Settings2,PanelsTopLeft,CalendarHeart,Activity} from "lucide-react";

type Item={href:string;label:string;permission?:string;adminOnly?:boolean;icon:any};
type Group={label:string;items:Item[]};
export default function AdminNavigation({isAdmin,permissions}:{isAdmin:boolean;permissions:string[]}){
 const pathname=usePathname();
 const groups:Group[]=[
  {label:"التعلّم والطلاب",items:[
   {href:"/admin/courses",label:"الدورات",icon:BookOpen,permission:"manage_courses"},
   {href:"/admin/quizzes",label:"الاختبارات",icon:ClipboardCheck,permission:"manage_courses"},
   {href:"/admin/students",label:"الطلاب",icon:Users,permission:"manage_students"},
   {href:"/admin/enrollments",label:"التسجيلات",icon:GraduationCap,permission:"manage_enrollments"},
   {href:"/admin/course-progress",label:"إنجاز الطلاب",icon:Activity,permission:"view_course_progress"},
   {href:"/admin/certificates",label:"الشهادات",icon:Award,permission:"manage_certificates"}
  ]},
  {label:"البرامج والفعاليات",items:[
   {href:"/admin/initiatives",label:"المبادرات",icon:CalendarDays,permission:"manage_initiatives"},
   {href:"/admin/activities",label:"مساحة الأنشطة",icon:Activity,permission:"manage_operations"},
   {href:"/admin/occasions",label:"المناسبات الإيمانية",icon:CalendarHeart,adminOnly:true}
  ]},
  {label:"التواصل والمجتمع",items:[
   {href:"/admin/announcements",label:"الإعلانات",icon:Megaphone,permission:"manage_announcements"},
   {href:"/admin/notifications",label:"مركز الإشعارات",icon:Bell,permission:"manage_notifications"},
   {href:"/admin/support",label:"الدعم والتواصل",icon:HelpCircle,permission:"manage_support"},
   {href:"/admin/reviews",label:"آراء المستخدمين",icon:MessageCircle,permission:"manage_reviews"}
  ]},
  {label:"التشغيل والتقارير",items:[
   {href:"/admin/operations",label:"اللجان والمهام والتقويم",icon:ClipboardList,permission:"manage_operations"},
   {href:"/admin/reports",label:"التقارير والتصدير",icon:FileSpreadsheet,permission:"view_reports"}
  ]},
  {label:"إعدادات المنصة",items:[
   {href:"/admin/homepage",label:"الصفحة الرئيسية",icon:PanelsTopLeft,permission:"manage_homepage"},
   {href:"/admin/dashboard-layout",label:"ترتيب لوحة الطالب",icon:Settings2,permission:"manage_dashboard_layout"},
   {href:"/admin/staff-access",label:"صلاحيات المشرفين",icon:ShieldCheck,adminOnly:true}
  ]}
 ];
 const active=(href:string)=>href==="/admin"?pathname==="/admin":pathname===href||pathname.startsWith(href+"/");
 const visibleGroups=groups.map(group=>({...group,items:group.items.filter(item=>isAdmin||(item.permission?permissions.includes(item.permission):!!item.adminOnly&&false))})).filter(group=>group.items.length);
 return <aside className="admin-sidebar" aria-label="قائمة الإدارة">
  <div className="admin-nav-intro"><span className="admin-nav-intro-mark"><LayoutDashboard size={17}/></span><div><b>مركز الإدارة</b><small>إدارة مِداد وتنظيمها</small></div></div>
  {isAdmin&&<Link href="/admin" aria-current={active("/admin")?"page":undefined} className={"admin-nav-link admin-nav-home"+(active("/admin")?" active":"")}><LayoutDashboard size={18}/>الرئيسية{active("/admin")&&<span/>}</Link>}
  {visibleGroups.map((group,index)=><section className="admin-nav-group" key={group.label}>
   <div className="sidebar-label">{group.label}</div>
   {group.items.map(item=>{const Icon=item.icon;const selected=active(item.href);return <Link key={item.href} href={item.href} aria-current={selected?"page":undefined} className={"admin-nav-link"+(selected?" active":"")}><Icon size={17}/><span className="admin-nav-link-label">{item.label}</span>{selected&&<i/>}</Link>})}
  </section>)}
  <div className="sidebar-divider"/>
  <div className="sidebar-label">معاينة الموقع</div>
  <Link href="/courses" className="admin-nav-link"><BookOpen size={17}/><span className="admin-nav-link-label">معاينة الدورات</span></Link>
 </aside>;
}
