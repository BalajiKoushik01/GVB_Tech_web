import { ImageResponse } from "next/og";
export const dynamic="force-static";
export function GET(){
 return new ImageResponse(<div style={{display:"flex",width:"100%",height:"100%",background:"#081323",color:"#f5f8fc",padding:"70px 80px",flexDirection:"column",justifyContent:"space-between",border:"22px solid #183047"}}>
  <div style={{display:"flex",alignItems:"center",gap:20,fontSize:30,letterSpacing:4,color:"#a8d6e8"}}><div style={{display:"flex",width:50,height:50,border:"2px solid #8ac7bf",borderRadius:12,alignItems:"center",justifyContent:"center"}}>G</div>GVB TECH SOLUTIONS</div>
  <div style={{display:"flex",flexDirection:"column",fontSize:65,lineHeight:1.1,fontWeight:700}}><span>Software, automation</span><span style={{color:"#8ac7bf"}}>&amp; analytics.</span><span style={{fontSize:32,fontWeight:400,marginTop:24}}>Technology built around your business.</span></div>
  <div style={{display:"flex",fontSize:25,color:"#a8d6e8"}}>gvbtech.in　·　India</div>
 </div>,{width:1200,height:630});
}
