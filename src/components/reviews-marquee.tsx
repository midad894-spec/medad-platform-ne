"use client";

import {useEffect,useRef,useState} from "react";
import {MessageCircle,Star} from "lucide-react";

export type PublicReview={id:string;display_name:string;affiliation:string|null;content:string};
export type ReviewsSettings={section_eyebrow:string;section_title:string;section_description:string;helper_text:string;is_enabled:boolean};
const defaults:ReviewsSettings={section_eyebrow:"أَثَرٌ نَسْعَدُ بِهِ",section_title:"ماذا يقول روّاد مِداد؟",section_description:"كلماتٌ نعتز بها، وتجاربُ تلهمنا لمواصلة البناء.",helper_text:"اضغط على الشريط لإيقاف الحركة، واضغط خارجه لاستئنافها.",is_enabled:true};

export default function ReviewsMarquee({reviews,settings:providedSettings}:{reviews:PublicReview[];settings?:ReviewsSettings}){
 const settings={...defaults,...providedSettings};
 const [paused,setPaused]=useState(false);
 const root=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const resume=(event:PointerEvent)=>{
   if(root.current&&!root.current.contains(event.target as Node))setPaused(false);
  };
  document.addEventListener("pointerdown",resume);
  return()=>document.removeEventListener("pointerdown",resume);
 },[]);
 if(!settings.is_enabled||!reviews.length)return null;
 const cards=[...reviews,...reviews];
 return <section className="reviews-section" aria-label={settings.section_title}>
  <div className="container">
   <div className="reviews-heading"><div><span className="section-eyebrow">{settings.section_eyebrow}</span><h2>{settings.section_title}</h2><p>{settings.section_description}</p></div><span className="reviews-heading-mark"><MessageCircle size={22}/></span></div>
  </div>
  <div ref={root} className={"reviews-marquee"+(paused?" is-paused":"")} onClick={()=>setPaused(true)} role="button" tabIndex={0} aria-label={paused?"استئناف عرض الآراء":"إيقاف عرض الآراء مؤقتًا"} aria-pressed={paused} onKeyDown={event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();setPaused(true);}}}>
   <div className="reviews-track">{cards.map((review,index)=><article className="review-card" key={review.id+"-"+index}><div className="review-stars" aria-label="رأي مستخدم"><Star/><Star/><Star/><Star/><Star/></div><p>«{review.content}»</p><div className="review-author"><span>{review.display_name.trim().slice(0,1)}</span><div><b>{review.display_name}</b>{review.affiliation&&<small>{review.affiliation}</small>}</div></div></article>)}</div>
  </div>
  <div className="container"><p className="reviews-hint">{settings.helper_text}</p></div>
 </section>;
}
