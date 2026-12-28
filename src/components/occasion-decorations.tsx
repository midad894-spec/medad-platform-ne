import {MoonStar,Sparkles,Star} from "lucide-react";
type Occasion="ramadan"|"eid_fitr"|"eid_adha";
const content:Record<Occasion,{title:string;subtitle:string;mark:string}>={
 ramadan:{title:"رَمَضَانُ كَرِيم",subtitle:"شَهْرُ الْقُرْآنِ وَالْغُفْرَان",mark:"☾"},
 eid_fitr:{title:"عِيدُ فِطْرٍ مُبَارَك",subtitle:"تَقَبَّلَ اللَّهُ مِنَّا وَمِنْكُمْ",mark:"✧"},
 eid_adha:{title:"عِيدُ أَضْحَى مُبَارَك",subtitle:"أَيَّامُ ذِكْرٍ وَتَكْبِيرٍ وَقُرْبَان",mark:"✦"}
};
export default function OccasionDecorations({occasion}:{occasion:string}){
 if(occasion==="none"||!(occasion in content))return null;
 const active=content[occasion as Occasion];
 return <aside className={"occasion-banner occasion-"+occasion} role="region" aria-label={active.title} dir="rtl">
  <span className="occasion-ornament occasion-ornament-start" aria-hidden="true">{occasion==="ramadan"?"🏮":"✧"}</span>
  <span className="occasion-crescent" aria-hidden="true">{active.mark}</span>
  <span className="occasion-copy"><strong>{active.title}</strong><small>{active.subtitle}</small></span>
  <span className="occasion-ornament occasion-ornament-end" aria-hidden="true">{occasion==="ramadan"?"🏮":"✧"}</span>
 </aside>;
}
