import "./contact.css";
import ContactForm from "./ContactForm";
import { validEnquiryService } from "@/lib/service-pages";
export default async function ContactPage({searchParams}:{searchParams:Promise<{service?:string|string[]}>}){
 const params=await searchParams;
 return <ContactForm initialService={validEnquiryService(params.service)}/>;
}
