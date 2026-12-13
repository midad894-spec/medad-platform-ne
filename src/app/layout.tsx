import type { Metadata } from "next";
import "./globals.css";
export const metadata:Metadata={title:"مِداد | يسري بنور اليقين",description:"منصة مِداد التعليمية؛ علمٌ يُتعلّم وأثرٌ يُثمر."};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="ar" dir="rtl"><body>{children}</body></html>}