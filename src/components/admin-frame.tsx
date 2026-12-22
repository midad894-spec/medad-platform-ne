import Link from "next/link";
import {ReactNode} from "react";
import {ArrowLeft,BookOpen} from "lucide-react";
import AdminNavigation from "@/components/admin-navigation";
import {getStaffAccess} from "@/lib/admin-access";
export default async function AdminFrame({title,description,children}:{title:string;description:string;children:ReactNode}){
 const access=await getStaffAccess();
 return <main className="admin-shell min-h-screen"><header className="admin-topbar"><div className="container flex h-[76px] items-center justify-between"><a href="https://medad-platform-ne.vercel.app/" target="_blank" rel="noopener noreferrer" className="brand-lockup"><span className="brand-mark"><BookOpen size={23}/></span><span><b>مِداد</b><small>إدارة المنصة</small></span></a><a href="https://medad-platform-ne.vercel.app/" target="_blank" rel="noopener noreferrer" className="admin-view-site">عرض الموقع <ArrowLeft size={15}/></a></div></header><div className="container admin-layout"><AdminNavigation isAdmin={access.isAdmin} permissions={access.permissions}/><div className="admin-main"><div className="admin-page-heading"><div><div className="section-eyebrow">مِداد | مَسَاحَةُ الْإِدَارَة</div><h1>{title}</h1><p>{description}</p></div></div><div className="admin-subpage-content">{children}</div></div></div></main>;
}
