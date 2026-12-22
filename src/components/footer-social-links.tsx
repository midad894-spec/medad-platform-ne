import {Youtube,Send,Facebook,Instagram,AtSign,Globe,MessageCircle} from "lucide-react";
function iconFor(label:string,url:string){
 const value=(label+" "+url).toLowerCase();
 if(/youtube|يوتيوب/.test(value))return <Youtube size={21} strokeWidth={2.2}/>;
 if(/telegram|تليجرام|تلغرام/.test(value))return <Send size={20} strokeWidth={2.2}/>;
 if(/facebook|فيسبوك/.test(value))return <Facebook size={21} strokeWidth={2.2}/>;
 if(/instagram|انستجرام|إنستغرام/.test(value))return <Instagram size={21} strokeWidth={2.2}/>;
 if(/whatsapp|واتساب/.test(value))return <MessageCircle size={21} strokeWidth={2.2}/>;
 if(/twitter|x\.com|تويتر/.test(value))return <AtSign size={20} strokeWidth={2.2}/>;
 return <Globe size={20} strokeWidth={2.1}/>;
}
export default function FooterSocialLinks({links}:{links:{label:string;url:string}[]}){
 if(!links.length)return null;
 return <div className="mt-5 flex flex-wrap items-center justify-center gap-3 sm:justify-end">{links.map(item=><a key={item.url} href={item.url} target="_blank" rel="noopener noreferrer" aria-label={item.label} title={item.label} className="inline-flex h-12 items-center gap-2 rounded-full border border-white/10 bg-white/10 px-4 text-sm font-semibold text-[#f3f0e6] transition hover:-translate-y-0.5 hover:bg-white/20">{iconFor(item.label,item.url)}<span>{item.label}</span></a>)}</div>;
}
