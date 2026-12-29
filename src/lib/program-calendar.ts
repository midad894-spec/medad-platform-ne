export type ProgramCalendarItem={id:string;title:string;description:string|null;item_type:string;starts_at:string;ends_at:string|null;course_id:string|null;initiative_id:string|null;activity_id?:string|null};
function dateOnlyAtQatar(value:string|null|undefined){if(!value)return null;return /^\d{4}-\d{2}-\d{2}$/.test(value)?new Date(value+"T09:00:00+03:00").toISOString():new Date(value).toISOString();}
export function buildProgramCalendarItems(courses:any[],initiatives:any[]):ProgramCalendarItem[]{
 const items:ProgramCalendarItem[]=[];
 for(const c of courses||[]){
  if(c.calendar_visible===false||c.published===false||c.status&&c.status!=="published")continue;
  const add=(id:string,title:string,date:string|null|undefined,type:string,description:string)=>{if(date)items.push({id,title,description,item_type:type,starts_at:dateOnlyAtQatar(date)!,ends_at:null,course_id:c.id,initiative_id:null,activity_id:null});};
  add("course-open-"+c.id,"فتح الدورة: "+c.title,c.starts_at,"course_open","موعد فتح الدورة وإتاحتها للمشاركين.");
  add("course-registration-close-"+c.id,"إغلاق التسجيل: "+c.title,c.registration_closes_at,"course_registration_close","آخر موعد للتسجيل في هذه الدورة.");
  add("course-close-"+c.id,"ختام الدورة: "+c.title,c.ends_at,"course_close","موعد نهاية الدورة.");
 }
 for(const x of initiatives||[]){
  if(x.is_visible===false||x.calendar_visible===false||!["published","closed"].includes(x.status))continue;
  const add=(id:string,title:string,date:string|null|undefined,type:string,description:string)=>{if(date)items.push({id,title,description,item_type:type,starts_at:dateOnlyAtQatar(date)!,ends_at:null,course_id:null,initiative_id:x.id,activity_id:null});};
  add("initiative-registration-open-"+x.id,"فتح التسجيل: "+x.title,x.registration_opens_at,"initiative_registration_open","موعد فتح التسجيل في المبادرة.");
  add("initiative-open-"+x.id,"انطلاق المبادرة: "+x.title,x.start_date,"initiative_open","موعد بداية المبادرة.");
  if(x.start_date&&x.end_date&&x.start_date<=x.end_date){
   const cursor=new Date(x.start_date+"T12:00:00Z");const last=new Date(x.end_date+"T12:00:00Z");let count=0;
   cursor.setUTCDate(cursor.getUTCDate()+1);
   while(cursor<last&&count<550){const date=cursor.toISOString().slice(0,10);add("initiative-active-"+x.id+"-"+date,"مستمرة: "+x.title,date,"initiative_active","المبادرة مستمرة خلال هذه المدة.");cursor.setUTCDate(cursor.getUTCDate()+1);count++;}
  }
  add("initiative-registration-close-"+x.id,"إغلاق التسجيل: "+x.title,x.registration_closes_at,"initiative_registration_close","آخر موعد للتسجيل في المبادرة.");
  add("initiative-close-"+x.id,"ختام المبادرة: "+x.title,x.end_date,"initiative_close","موعد نهاية المبادرة.");
 }
 return items;
}