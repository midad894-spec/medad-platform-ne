import type {Metadata} from "next";import "./globals.css";
export const metadata:Metadata={title:"مِداد | يسري بنور اليقين",description:"مِداد؛ بيئةٌ للعلم والبناء، ومساراتٌ تُحسن ترتيب المعرفة حتى يمتد أثرها في العمل.",manifest:"/manifest.webmanifest",applicationName:"مِداد",appleWebApp:{capable:true,title:"مِداد",statusBarStyle:"default"},formatDetection:{telephone:false}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="ar" dir="rtl"><body>{children}</body></html>}
