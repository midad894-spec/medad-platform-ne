"use client";
export default function CloseEditButton(){return <button type="button" onClick={e=>{const details=e.currentTarget.closest("details");if(details)details.open=false}} className="rounded-xl border border-stone-300 bg-white px-5 py-3 text-sm font-bold text-stone-600 transition hover:bg-stone-50">إلغاء التعديل</button>}
