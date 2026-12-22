"use client";
import {useEffect,useState} from "react";
import {CheckCircle2,X} from "lucide-react";
export default function AdminActionToast({message}:{message?:string}){
 const [visible,setVisible]=useState(Boolean(message));
 useEffect(()=>{if(!message)return;const t=window.setTimeout(()=>setVisible(false),3600);return()=>window.clearTimeout(t)},[message]);
 if(!visible||!message)return null;
 return <div role="status" aria-live="polite" className="fixed bottom-5 left-1/2 z-[100] flex -translate-x-1/2 items-center gap-3 rounded-xl border border-[#c9e3ce] bg-[#eaf6ed] px-4 py-3 text-sm font-bold text-[#23683b] shadow-lg"><CheckCircle2 size={19}/><span>{message}</span><button type="button" aria-label="إغلاق" onClick={()=>setVisible(false)}><X size={16}/></button></div>;
}
