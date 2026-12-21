"use client";

import {useState} from "react";
import {ArrowDown,ArrowUp,GripVertical} from "lucide-react";

type Section={key:string;label:string};
export default function DashboardOrderEditor({sections,initialOrder,saveAction,pointsVisible}:{sections:Section[];initialOrder:string[];saveAction:(formData:FormData)=>Promise<void>;pointsVisible:boolean}){
 const [order,setOrder]=useState(()=>{const valid=initialOrder.filter(key=>sections.some(s=>s.key===key));return [...valid,...sections.map(s=>s.key).filter(key=>!valid.includes(key))]});
 function move(index:number,delta:number){const target=index+delta;if(target<0||target>=order.length)return;setOrder(current=>{const next=[...current];[next[index],next[target]]=[next[target],next[index]];return next;});}
 const byKey=new Map(sections.map(s=>[s.key,s]));
 return <form action={saveAction} className="dashboard-order-editor">
  <ol className="dashboard-order-list">{order.map((key,index)=>{const section=byKey.get(key)!;return <li key={key} className="dashboard-order-item"><span className="dashboard-order-number">{index+1}</span><GripVertical size={17} className="text-[#9a9f95]"/><b>{section.label}</b><input type="hidden" name={key} value={index+1}/><div className="dashboard-order-moves"><button type="button" onClick={()=>move(index,-1)} disabled={index===0} aria-label={"تقديم "+section.label}><ArrowUp size={16}/></button><button type="button" onClick={()=>move(index,1)} disabled={index===order.length-1} aria-label={"تأخير "+section.label}><ArrowDown size={16}/></button></div></li>})}</ol>
  <label className="mt-4 flex items-center gap-3 rounded-xl border border-[#e8e4d8] bg-[#faf9f4] p-4 text-sm font-bold"><input type="checkbox" name="points_visible" defaultChecked={pointsVisible}/> إظهار سجل النقاط للطلاب</label><p className="admin-panel-desc">استخدم السهم لأعلى أو لأسفل لتحديد موضع كل قسم. الترتيب يُطبّق على لوحة جميع الطلاب.</p>
  <button type="submit" className="dashboard-order-save">حفظ الترتيب الجديد</button>
 </form>;
}
