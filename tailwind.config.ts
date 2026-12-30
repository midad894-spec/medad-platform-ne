import type { Config } from "tailwindcss";
const config: Config = { content:["./src/**/*.{js,ts,jsx,tsx,mdx}"],theme:{extend:{colors:{medad:{green:"#405B5A",deep:"#202D32",gold:"#A28C67",cream:"#F4F2E9",paper:"#E9E5D8",sage:"#71817A"}},fontFamily:{arabic:["Noto Naskh Arabic","Geeza Pro","Traditional Arabic","Tahoma","Arial","sans-serif"]}}},plugins:[]};
export default config;
