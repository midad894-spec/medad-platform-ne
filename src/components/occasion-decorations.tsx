type Occasion="ramadan"|"eid_fitr"|"eid_adha";
const content:Record<Occasion,{title:string;subtitle:string;mark:string}>={
 ramadan:{title:"رَمَضَانُ كَرِيم",subtitle:"شَهْرُ الْقُرْآنِ وَالْغُفْرَان",mark:"☾"},
 eid_fitr:{title:"عِيدُ فِطْرٍ مُبَارَك",subtitle:"تَقَبَّلَ اللَّهُ مِنَّا وَمِنْكُمْ",mark:"✧"},
 eid_adha:{title:"عِيدُ أَضْحَى مُبَارَك",subtitle:"أَيَّامُ ذِكْرٍ وَتَكْبِيرٍ وَقُرْبَان",mark:"✦"}
};
function Lantern({size="normal",delay=0}:{size?:"small"|"normal"|"large";delay?:number}){
 return <span className={`ramadan-lantern lantern-${size}`} style={{"--lantern-delay":`${delay}s`} as React.CSSProperties} aria-hidden="true"><i className="lantern-thread"/><i className="lantern-cap"/><i className="lantern-dome"/><i className="lantern-glass"><b/></i><i className="lantern-base"/></span>;
}
export default function OccasionDecorations({occasion}:{occasion:string}){
 if(occasion==="none"||!(occasion in content))return null;
 const active=content[occasion as Occasion];
 const ramadan=occasion==="ramadan";
 return <aside className={"occasion-banner occasion-"+occasion+(ramadan?" occasion-banner-ramadan":"")} role="region" aria-label={active.title} dir="rtl">
  {ramadan&&<div className="ramadan-garland" aria-hidden="true"><span>✦</span><span>☾</span><span>✧</span><span>☆</span><span>✦</span><span>☪</span><span>✧</span><span>☆</span><span>✦</span></div>}
  {ramadan&&<div className="ramadan-lantern-row" aria-hidden="true"><Lantern size="large" delay={0}/><Lantern size="small" delay={.5}/><Lantern size="normal" delay={.2}/><Lantern size="small" delay={.8}/><Lantern size="large" delay={.3}/></div>}
  <span className="occasion-ornament occasion-ornament-start" aria-hidden="true">{ramadan?"✧":"✧"}</span>
  <span className="occasion-crescent" aria-hidden="true">{ramadan?"☾":active.mark}</span>
  <span className="occasion-copy"><strong>{active.title}</strong><small>{active.subtitle}</small></span>
  <span className="occasion-crescent occasion-crescent-end" aria-hidden="true">{ramadan?"☪":"✦"}</span>
  <span className="occasion-ornament occasion-ornament-end" aria-hidden="true">✧</span>
  {ramadan&&<div className="ramadan-lantern-row ramadan-lantern-row-bottom" aria-hidden="true"><Lantern size="small" delay={.4}/><Lantern size="normal" delay={.1}/><Lantern size="small" delay={.7}/></div>}
 </aside>;
}
