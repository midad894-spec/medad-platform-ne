"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {LayoutDashboard,Users,GraduationCap,Award,BookOpen,ClipboardList,HelpCircle,CalendarDays,Megaphone,Bell,FileSpreadsheet} from "lucide-react";

const icons={LayoutDashboard,Users,GraduationCap,Award,BookOpen,ClipboardList,HelpCircle,CalendarDays,Megaphone,Bell,FileSpreadsheet};
type IconName=keyof typeof icons;
export default function AdminNavigation({items}:{items:{href:string;label:string;icon:string}[]}){
 const pathname=usePathname();
 return <>{items.map(item=>{const Icon=icons[item.icon as IconName];const active=pathname===item.href||item.href!=="/admin"&&pathname.startsWith(item.href+"/");return <Link key={item.href} href={item.href} aria-current={active?"page":undefined} className={active?"admin-nav-link active":"admin-nav-link"}><Icon size={18}/>{item.label}{active&&<span/>}</Link>})}</>;
}
