import type { Config } from "tailwindcss";
const config: Config = { content:["./src/**/*.{js,ts,jsx,tsx,mdx}"],theme:{extend:{colors:{medad:{green:"#174B36",deep:"#123D2C",gold:"#D6B56D",cream:"#F3F0E6",paper:"#E8DFC9"}},fontFamily:{arabic:["Tahoma","Arial","sans-serif"]}}},plugins:[]};
export default config;