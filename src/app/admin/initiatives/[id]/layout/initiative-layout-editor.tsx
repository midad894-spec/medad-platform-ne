"use client";
import {useState} from "react";
import {ArrowDown,ArrowUp,GripVertical,Eye,EyeOff} from "lucide-react";
type Section={key:string;label:string};
export default function InitiativeLayoutEditor({sections,initialOrder,hiddenSections,theme,saveAction}:{sections:Section[];initialOrder:string[];hiddenSections:string[];theme:string;saveAction:(formData:FormData)=>Promise<void>}){
 const [order,setOrder]=useState(()=>{const valid=initialOrder.filter(k=>sections.some(s=>s.key===k));return [...valid,...sections.map(s=>s.key).filter(k=>!valid.includes(k))]});
 const [hidden,setHidden]=useState<string[]>(hiddenSections);
 const byKey=new Map(sections.map(s=>[s.key,s]));
 function move(i:number,d:number){const n=i+d;if(n<0||n>=order.length)return;setOrder(v=>{const a=[...v];[a[i],a[n]]=[a[n],a[i]];return a;});}
 return <form action={saveAction} className="space-y-5">
  <ol className="dashboard-order-list">{order.map((key,i)=>{const section=byKey.get(key)!;const off=hidden.includes(key);return <li key={key} className="dashboard-order-item"><span className="dashboard-order-number">{i+1}</span><GripVertical size={17} className="text-[#9a9f95]"/><b className="min-w-0 flex-1">{section.label}</b><input type="hidden" name={"order_"+key} value={i+1}/><label className="flex items-center gap-1 text-xs font-bold text-[#45634c]"><input type="checkbox" name={"visible_"+key} checked={!off} onChange={e=>setHidden(v=>e.target.checked?v.filter(x=>x!==key):[...v,key])}/>{off?<EyeOff size={15}/>:<Eye size={15}/>}<span>{off?"مخفي":"ظاهر"}</span></label><div className="dashboard-order-moves"><button type="button" onClick={()=>move(i,-1)} disabled={i===0} aria-label={"تقديم "+section.label}><ArrowUp size={16}/></button><button type="button" onClick={()=>move(i,1)} disabled={i===order.length-1} aria-label={"تأخير "+section.label}><ArrowDown size={16}/></button></div></li>})}</ol>
  <div className="rounded-2xl border border-[#e6dfca] bg-[#fbf8ef] p-4"><label className="block text-sm font-bold text-[#244633]">الهوية اللونية للمبادرة<select name="theme" defaultValue={theme} className="mt-2 w-full rounded-xl border border-[#ded7c5] bg-white p-3 text-sm"><option value="olive">أخضر زيتوني وذهبي هادئ</option><option value="classic">أخضر مداد الكلاسيكي</option><option value="warm">كريمي دافئ ولمسات ذهبية</option></select></label><p className="mt-2 text-xs leading-6 text-stone-500">يمكنك إظهار أو إخفاء أي قسم وتغيير موضعه. لا يؤدي الإخفاء إلى حذف بيانات المشاركين أو سجلاتهم.</p></div>
  <button type="submit" className="dashboard-order-save">حفظ ترتيب صفحة عن المضاجع</button>
 </form>;
}
