"use client";

import {MessageCircle,Star,ArrowLeft} from "lucide-react";
import Link from "next/link";

export type PublicReview={id:string;display_name:string;affiliation:string|null;content:string};
export type ReviewsSettings={section_eyebrow:string;section_title:string;section_description:string;helper_text?:string;is_enabled:boolean};
const defaults:ReviewsSettings={section_eyebrow:"تجارب أهل مداد",section_title:"صدى الأثر",section_description:"كلماتٌ بقي أثرها، وتجاربٌ نعتز بها ونمضي على هديها.",is_enabled:true};

export default function ReviewsMarquee({reviews,settings:providedSettings}:{reviews:PublicReview[];settings?:ReviewsSettings}){
 const settings={...defaults,...providedSettings};
 if(!settings.is_enabled||!reviews.length)return null;
 const cards=[...reviews,...reviews];
 return <section className="reviews-section" aria-label={settings.section_title}>
  <div className="container">
   <div className="reviews-heading"><div><span className="section-eyebrow">{settings.section_eyebrow}</span><h2>{settings.section_title}</h2><p>{settings.section_description}</p></div><span className="reviews-heading-mark"><MessageCircle size={22}/></span></div>
  </div>
  <div className="reviews-marquee" aria-label="آراء وتجارب أعضاء مِداد">
   <div className="reviews-track">{cards.map((review,index)=><article className="review-card" key={review.id+"-"+index}><div className="review-stars" aria-label="رأي مستخدم"><Star/><Star/><Star/><Star/><Star/></div><p>{review.content}</p><div className="review-card-footer"><div className="review-author"><span>{review.display_name.trim().slice(0,1)}</span><div><b>{review.display_name}</b>{review.affiliation&&<small>{review.affiliation}</small>}</div></div><Link href={`/reviews/${review.id}`} className="review-read-more">عرض المزيد <ArrowLeft size={13}/></Link></div></article>)}</div>
  </div>
 </section>;
}
