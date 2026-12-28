import type {Metadata} from "next";
import "./globals.css";
import {createClient} from "@/lib/supabase/server";
import OccasionDecorations from "@/components/occasion-decorations";
export const metadata:Metadata={title:"مِداد | يسري بنور اليقين",description:"مِداد؛ بيئةٌ للعلم والبناء، ومساراتٌ تُحسن ترتيب المعرفة حتى يمتد أثرها في العمل.",manifest:"/manifest.webmanifest",applicationName:"مِداد",appleWebApp:{capable:true,title:"مِداد",statusBarStyle:"default"},formatDetection:{telephone:false}};
export default async function RootLayout({children}:{children:React.ReactNode}){
 let occasion="none";
 try{const db=await createClient();const {data}=await db.from("platform_occasion_settings").select("active_occasion").eq("id",true).maybeSingle();occasion=data?.active_occasion||"none";}catch{occasion="none";}
 return <html lang="ar" dir="rtl"><body><OccasionDecorations occasion={occasion}/>{children}</body></html>;
}
