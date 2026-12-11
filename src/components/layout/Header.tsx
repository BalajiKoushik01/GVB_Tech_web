"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown, ChevronRight, LockKeyhole, Menu, X } from "lucide-react";

const pages = [
  { label: "Expertise", href: "/services" },
  { label: "Work", href: "/portfolio" },
  { label: "About", href: "/about" },
  { label: "Journal", href: "/blog" },
  { label: "Markets", href: "/markets" },
  { label: "Careers", href: "/careers" },
  { label: "Saree Shop", href: "/shop" },
];
const tools = [
  { label: "Workflow calculator", href: "/tools/workflow-estimator" },
  { label: "Try WeaveCore", href: "/tools/weavecore" },
];

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const toolsMenu = useRef<HTMLDetailsElement>(null);
  const isActive = (href: string) => pathname === href || (href !== "/" && pathname.startsWith(href + "/"));

  useEffect(() => {
    const desktop = window.matchMedia("(width > 1100px)");
    const closeOnResize = () => {
      setOpen(false);
      if (toolsMenu.current) toolsMenu.current.open = false;
    };
    desktop.addEventListener("change", closeOnResize);
    return () => desktop.removeEventListener("change", closeOnResize);
  }, []);

  function closeMenus() {
    setOpen(false);
    if (toolsMenu.current) toolsMenu.current.open = false;
  }

  return (
    <header className="gvb-site-header"
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) closeMenus(); }}
      onKeyDown={event => {
        if (event.key !== "Escape") return;
        if (open) toggle.current?.focus();
        if (toolsMenu.current?.open) toolsMenu.current.querySelector("summary")?.focus();
        closeMenus();
      }}>
      <div className="gvb-shell gvb-header-inner">
        <Link href="/" className="gvb-brand" aria-label="GVB Tech Solutions — go to homepage" data-no-magnetic
          onClick={() => {
            closeMenus();
            if (pathname === "/") window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
          }}>
          <Image src="/logo_icon.png" alt="" width={39} height={39} priority />
          <span><b>GVB TECH</b><small>SOLUTIONS</small></span>
        </Link>
        <nav className="gvb-desktop-nav" aria-label="Primary navigation">
          {pages.map(item => <Link key={item.href} href={item.href} aria-current={isActive(item.href) ? "page" : undefined} onClick={closeMenus}>{item.label}</Link>)}
          <details ref={toolsMenu} className="gvb-tools-menu"
            onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false; }}>
            <summary>Tools <ChevronDown size={14} aria-hidden="true" /></summary>
            <div>
              {tools.map(item => <Link key={item.href} href={item.href} aria-current={isActive(item.href) ? "page" : undefined} onClick={closeMenus}>{item.label}</Link>)}
            </div>
          </details>
          {/* The workspace is a server-rendered HTML route. Use a document navigation. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/admin/workspace" className="gvb-admin-link"><LockKeyhole size={14} aria-hidden="true" /> Admin</a>
        </nav>
        <Link href="/contact" className="gvb-header-cta">Let&apos;s talk <ArrowRight size={16} aria-hidden="true" /></Link>
        <button ref={toggle} type="button" className="gvb-menu-toggle" aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open} aria-controls="gvb-mobile-navigation" onClick={() => setOpen(!open)}>
          {open ? <X size={23} aria-hidden="true" /> : <Menu size={23} aria-hidden="true" />}
        </button>
      </div>
      <nav id="gvb-mobile-navigation" aria-label="Mobile navigation" className={open ? "gvb-mobile-nav open" : "gvb-mobile-nav"}>
        {[{ label: "Start a conversation", href: "/contact" }, ...pages, ...tools].map(item => (
          <Link key={item.href} href={item.href} aria-current={isActive(item.href) ? "page" : undefined} onClick={closeMenus}>
            {item.label}<ChevronRight size={18} aria-hidden="true" />
          </Link>
        ))}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/admin/workspace"><span className="gvb-admin-link"><LockKeyhole size={16} aria-hidden="true" /> Admin</span><ChevronRight size={18} aria-hidden="true" /></a>
      </nav>
    </header>
  );
}
