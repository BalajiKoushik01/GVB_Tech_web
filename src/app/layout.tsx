import type { Metadata } from "next";
import { pageMetadata, organization } from "@/lib/seo";
import { JsonLd } from "@/components/content/JsonLd";
import "./globals.css";
import "./premium.css";
import "./refinement.css";
import "./improvements.css";
import { BackToTop } from "@/components/ui/BackToTop";
import { MagneticInteractions } from "@/components/ui/MagneticInteractions";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { WebsiteEngagement } from "@/components/analytics/WebsiteEngagement";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
const home=pageMetadata("/","Custom Software & Business Automation in India","GVB Tech Solutions in Andhra Pradesh builds custom software, workflow automation, AI systems, dashboards and websites. Explore our free tools or discuss a project.");
export const metadata:Metadata={
 ...home,alternates:undefined,title:{default:"Custom Software & Business Automation in India | GVB Tech Solutions",template:"%s | GVB Tech Solutions"},
 metadataBase:new URL("https://gvbtech.in"),
 icons:{icon:[{url:"/GVB_tech_logo.png",type:"image/png"}],shortcut:"/GVB_tech_logo.png",apple:"/GVB_tech_logo.png"},
 robots:{index:true,follow:true}
};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body className="antialiased min-h-screen flex flex-col bg-[#081323] text-white"><a className="gvb-skip-link" href="#main-content">Skip to content</a><JsonLd data={organization}/><Header/><MagneticInteractions/><main id="main-content" className="flex-1">{children}</main><Footer/><BackToTop/><WebsiteEngagement/><Analytics/><SpeedInsights/></body></html>}