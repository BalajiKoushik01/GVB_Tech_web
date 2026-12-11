"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronRight, Menu, X } from "lucide-react";
const nav=[{label:"Home",href:"/"},{label:"Expertise",href:"/services"},{label:"Work",href:"/portfolio"},{label:"About",href:"/about"},{label:"Insights",href:"/blog"},{label:"Markets",href:"/markets"},{label:"Careers",href:"/careers"},{label:"Saree Shop",href:"/shop"}];
export function Header(){
 const [open,setOpen]=useState(false);
 const pathname=usePathname();
 const toggle=useRef<HTMLButtonElement>(null);
 const isActive=(href:string)=>pathname===href||(href!=="/"&&pathname.startsWith(href+"/"));
 useEffect(()=>{queueMicrotask(()=>setOpen(false));},[pathname]);
 useEffect(()=>{
   if(!open)return;
   const previous=document.body.style.overflow;
   document.body.style.overflow="hidden";
   const desktop=window.matchMedia("(width > 1100px)");
   const closeAtDesktop=()=>{if(desktop.matches)setOpen(false);};
   const onKeyDown=(event:KeyboardEvent)=>{
     if(event.key!=="Escape")return;
     setOpen(false);
     toggle.current?.focus();
   };
   desktop.addEventListener("change",closeAtDesktop);
   window.addEventListener("keydown",onKeyDown);
   return ()=>{
     document.body.style.overflow=previous;
     desktop.removeEventListener("change",closeAtDesktop);
     window.removeEventListener("keydown",onKeyDown);
   };
 },[open]);
 return <header className="gvb-site-header"><div className="gvb-shell gvb-header-inner">
   <Link href="/" className="gvb-brand" aria-label="GVB Tech Solutions — go to homepage" data-no-magnetic onClick={()=>{setOpen(false);if(pathname==="/"){window.scrollTo({top:0,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});}}}><Image src="/logo_icon.png" alt="" width={39} height={39} priority/><span><b>GVB TECH</b><small>SOLUTIONS</small></span></Link>
   <nav className="gvb-desktop-nav" aria-label="Primary navigation">{nav.map(item=><Link key={item.href} href={item.href} className={isActive(item.href)?"active":""} aria-current={isActive(item.href)?"page":undefined}>{item.label}</Link>)}</nav>
   <Link href="/contact" className="gvb-header-cta">Let&apos;s talk <ArrowRight size={16} aria-hidden="true"/></Link>
   <button ref={toggle} type="button" className="gvb-menu-toggle" aria-label={open?"Close menu":"Open menu"} aria-expanded={open} aria-controls="gvb-mobile-navigation" onClick={()=>setOpen(!open)}>{open?<X size={23}/>:<Menu size={23}/>}</button>
 </div><nav id="gvb-mobile-navigation" aria-label="Mobile navigation" className={"gvb-mobile-nav "+(open?"open":"")}>{nav.map(item=><Link key={item.href} href={item.href} aria-current={isActive(item.href)?"page":undefined} onClick={()=>setOpen(false)}>{item.label}<ChevronRight size={18} aria-hidden="true"/></Link>)}<Link href="/contact" aria-current={isActive("/contact")?"page":undefined} onClick={()=>setOpen(false)}>Start a conversation <ChevronRight size={18} aria-hidden="true"/></Link></nav></header>;
}