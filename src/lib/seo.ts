import type { Metadata } from "next";
export const siteName="GVB Tech Solutions";
export const siteUrl="https://gvbtech.in";
export const socialImage=siteUrl+"/social-card";
export const companyId=siteUrl+"/#organization";
export function pageMetadata(path:string,title:string,description:string,article?:{publishedTime?:string}):Metadata {
 const url=new URL(path,siteUrl).href;
 return {
  title,description,alternates:{canonical:url},
  openGraph:{siteName,type:article?"article":"website",locale:"en_IN",url,title,description,images:[{url:socialImage,width:1200,height:630,alt:siteName}],...(article?.publishedTime?{publishedTime:article.publishedTime}:{})},
  twitter:{card:"summary_large_image",title,description,images:[socialImage]}
 };
}
export const organization={"@context":"https://schema.org","@type":"Organization","@id":companyId,name:siteName,url:siteUrl,logo:siteUrl+"/GVB_tech_logo.png",email:"info@gvbtech.in",telephone:"+91 93819 58045",address:{"@type":"PostalAddress",addressLocality:"Madanapalle",addressRegion:"Andhra Pradesh",addressCountry:"IN"}};
export function breadcrumbs(items:{name:string;path:string}[]) {
 return {"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:[{name:"Home",path:"/"},...items].map((item,i)=>({"@type":"ListItem",position:i+1,name:item.name,item:new URL(item.path,siteUrl).href}))};
}
export function articleData(path:string,title:string,description:string,date?:string) {
 return {"@context":"https://schema.org","@type":"Article",headline:title,description,mainEntityOfPage:siteUrl+path,author:{"@id":companyId,"@type":"Organization",name:siteName,url:siteUrl},publisher:{"@id":companyId},...(date?{datePublished:date}:{})};
}
export function jsonLd(data:unknown){return JSON.stringify(data).replace(/</g,"\\u003c");}
