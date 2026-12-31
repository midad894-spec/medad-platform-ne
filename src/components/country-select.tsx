"use client";
import {useMemo,useId} from "react";
import {COUNTRY_CODES} from "@/lib/country-codes";
export default function CountrySelect({value,onChange,required=false,placeholder="ابحث عن الدولة"}:{value:string;onChange:(value:string)=>void;required?:boolean;placeholder?:string}){
 const id=useId();
 const countries=useMemo(()=>{const names=new Intl.DisplayNames(["ar"],{type:"region"});return COUNTRY_CODES.map(code=>({code,name:names.of(code)||code})).sort((a,b)=>a.name.localeCompare(b.name,"ar"));},[]);
 const listId="countries-"+id.replace(/:/g,"");
 return <><input list={listId} value={value} onChange={e=>onChange(e.target.value)} required={required} placeholder={placeholder} autoComplete="off" className="mt-2 w-full rounded-xl border border-[#dedfd5] bg-white p-3 font-normal"/><datalist id={listId}>{countries.map(c=><option key={c.code} value={c.name}/>)}</datalist></>;
}
