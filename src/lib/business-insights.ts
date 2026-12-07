// Business intelligence dimensions: finite categories, aggregate only, no browser identifier.
import { z } from "zod";

export const CHANNELS=["Direct / unattributed","LinkedIn","Google","Other search","Instagram","Facebook","WhatsApp","YouTube","Email","Other social","Other referral","Internal navigation"] as const;
export const CAMPAIGNS=["Public tools","Daily markets","Journal","Services","Portfolio"] as const;
export type Campaign=typeof CAMPAIGNS[number];
const campaignAliases:Record<string,Campaign>={"public-tools":"Public tools","daily-markets":"Daily markets","journal":"Journal","services":"Services","portfolio":"Portfolio"};
export function marketingCampaign(raw:string|null):Campaign|undefined{const value=raw?.toLowerCase()||"";return Object.hasOwn(campaignAliases,value)?campaignAliases[value]:undefined;}
export const SCREEN_BANDS=["Small screen","Medium screen","Large screen"] as const;
export const SCROLL_BANDS=["Not scrollable","0–24%","25–49%","50–74%","75–100%"] as const;
export const TIME_BANDS=["Under 10s","10–29s","30–59s","1–2 min","2–5 min"] as const;
export const DAYPARTS=["00–06 IST","06–12 IST","12–18 IST","18–24 IST"] as const;
export type Channel=typeof CHANNELS[number];
export type ScreenBand=typeof SCREEN_BANDS[number];
export type ScrollBand=typeof SCROLL_BANDS[number];

// No arbitrary UTM values or source URLs are retained, even if they contain personal data.
const sourceAliases:Record<string,Channel>={linkedin:"LinkedIn",google:"Google",bing:"Other search",duckduckgo:"Other search",yahoo:"Other search",instagram:"Instagram",facebook:"Facebook",whatsapp:"WhatsApp",youtube:"YouTube",email:"Email",newsletter:"Email",twitter:"Other social",x:"Other social",reddit:"Other social"};
export function trafficChannel(referrer:string,utmSource:string|null,utmMedium:string|null):Channel{
 const source=utmSource?.trim().toLowerCase()||"";
 if(Object.hasOwn(sourceAliases,source))return sourceAliases[source];
 if(utmMedium?.toLowerCase()==="email")return "Email";
 try{
  const host=new URL(referrer).hostname.toLowerCase();
  const matches=(domain:string)=>host===domain||host.endsWith("."+domain);
  if(matches("gvbtech.in"))return "Internal navigation";
  if(matches("linkedin.com"))return "LinkedIn";
  if(["google.com","google.co.in","google.co.uk","google.de","google.ca","google.com.au"].some(matches))return "Google";
  if(["bing.com","duckduckgo.com","search.yahoo.com"].some(matches))return "Other search";
  if(matches("instagram.com"))return "Instagram";
  if(matches("facebook.com")||matches("fb.com"))return "Facebook";
  if(matches("whatsapp.com")||matches("wa.me"))return "WhatsApp";
  if(matches("youtube.com")||matches("youtu.be"))return "YouTube";
  if(["x.com","twitter.com","t.co","reddit.com"].some(matches))return "Other social";
  return "Other referral";
 }catch{return "Direct / unattributed";}
}
export function screenBand(width:number):ScreenBand{return width<768?"Small screen":width<1024?"Medium screen":"Large screen";}
export function scrollBand(maxPercent:number,scrollable:boolean):ScrollBand{return !scrollable?"Not scrollable":maxPercent>=75?"75–100%":maxPercent>=50?"50–74%":maxPercent>=25?"25–49%":"0–24%";}
export function timeBand(seconds:number){return TIME_BANDS[seconds<10?0:seconds<30?1:seconds<60?2:seconds<120?3:4];}
export function daypart(now:number){return DAYPARTS[Math.floor(new Date(now+5.5*3600000).getUTCHours()/6)];}
export const publicPageDimension=z.string().max(120).regex(/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)?)?$/);
export const INTENT_ACTIONS=new Set(["contact_cta","email_click","phone_click","whatsapp_click","guide_email","guide_copy","enquiry_started","enquiry_attempted","enquiry_submitted"]);
