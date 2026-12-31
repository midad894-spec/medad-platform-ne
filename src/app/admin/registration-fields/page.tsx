import AdminFrame from "@/components/admin-frame";
import {requireStaffPermission} from "@/lib/admin-access";
import RegistrationFieldsEditor from "./registration-fields-editor";
import {saveRegistrationFields} from "./actions";
const defaults=[
 {key:"age",label:"العمر",type:"age",enabled:true,required:false,builtin:true},
 {key:"nationality",label:"الجنسية",type:"country",enabled:true,required:false,builtin:true},
 {key:"gender",label:"الجنس",type:"gender",enabled:true,required:false,builtin:true},
 {key:"residence_country",label:"الدولة المقيم بها",type:"country",enabled:true,required:false,builtin:true},
 {key:"phone",label:"رقم الهاتف",type:"phone",enabled:true,required:false,builtin:true}
];
export default async function RegistrationFieldsPage(){
 const {db}=await requireStaffPermission("manage_students");
 const {data}=await db.from("registration_form_settings").select("fields").eq("id",true).maybeSingle();
 return <AdminFrame title="بيانات إنشاء الحساب" description="تحكم في الحقول التي تظهر للعضو عند إنشاء حساب جديد.">
  <section className="admin-panel"><div className="admin-panel-heading"><div><span className="section-eyebrow">نموذج التسجيل</span><h2>الحقول والبيانات</h2><p className="mt-2 text-xs leading-6 text-stone-500">فعّل الحقول التي تحتاجها، واجعلها اختيارية أو إجبارية، وأضف حقولًا مخصصة عند الحاجة.</p></div><span className="admin-status published">قابل للتخصيص</span></div>
   <RegistrationFieldsEditor initialFields={data?.fields||defaults} saveAction={saveRegistrationFields}/>
  </section>
 </AdminFrame>;
}
