"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { ArrowRight, ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { contactChannels } from "@/lib/contact-channels";
import React, { useState, useRef } from "react";
import Link from "next/link";
import { enquiryChoices } from "@/lib/service-pages";
import { reportWebsiteAction } from "@/components/analytics/WebsiteEngagement";

const schema = z.object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(120,"Name is too long"),
    email: z.string().trim().email("Invalid email address").max(254,"Email is too long"),
    phone: z.string().max(30,"Phone is too long").optional(),
    service: z.string().min(1, "Please select a service"),
    message: z.string().trim().min(10, "Message must be at least 10 characters").max(5000,"Message is too long"),
    website: z.string().max(0).optional(),
});

type FormData = z.infer<typeof schema>;

export default function ContactForm({initialService}:{initialService:string}) {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [successMessage, setSuccessMessage] = useState("");
    const [submissionError, setSubmissionError] = useState("");
    const [fallbackUrl, setFallbackUrl] = useState("");
    const formStarted=useRef(false);
    function markStarted(){if(!formStarted.current){formStarted.current=true;reportWebsiteAction("enquiry_started");}}

    const { register, handleSubmit, formState: { errors }, reset } = useForm<FormData>({
        resolver: zodResolver(schema),
        defaultValues:{service:initialService},
    });

    const onSubmit = async (data: FormData) => {
        reportWebsiteAction("enquiry_attempted");
        setIsSubmitting(true);
        setSubmissionError("");
        setFallbackUrl("");

        try {
            const response = await fetch('/api/contact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });

            if (response.ok) {
                const result = await response.json();
                if (!result.success || typeof result.reference !== "string") throw new Error("No receipt received");
                setSuccessMessage("Your enquiry was received. Reference: " + result.reference + ". We will review what you shared.");
                reportWebsiteAction("enquiry_submitted");
                formStarted.current=false;
                reset();
            } else {
                throw new Error("Failed to submit");
            }
        } catch (error) {
            reportWebsiteAction("enquiry_failed");
            console.error("Submission failed", error instanceof Error ? error.name : "unknown");
            // Fallback to WhatsApp if DB fails
            const text = `Hello GVB Tech Solutions,\n\nI am ${data.name}.\nEmail: ${data.email}\n${data.phone ? `Phone: ${data.phone}` : ''}\nInterested Service: ${data.service}\n\nMessage:\n${data.message}`;
            const encodedText = encodeURIComponent(text);
            const whatsappUrl = `${contactChannels.whatsapp}?text=${encodedText}`;
            setSubmissionError("The form did not send. Your draft is still here. You can retry, or choose another contact method below.");
            setFallbackUrl(whatsappUrl);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="gvb-contact-editorial">
            <section className="gvb-shell gvb-contact-page" aria-labelledby="contact-title">
                <div className="gvb-contact-heading">
                    <p className="gvb-eyebrow"><span className="gvb-dot" />Contact GVB Tech</p>
                    <h1 id="contact-title">Discuss your <span>project.</span></h1>
                    <p>Tell us what you want to improve and where you’re getting stuck. A short description is enough to get started.</p>
                    <a className="gvb-contact-mobile-chat" href={contactChannels.whatsapp} target="_blank" rel="noopener noreferrer"><WhatsAppIcon width="19" height="19" />Chat on WhatsApp<ArrowUpRight size={15} aria-hidden="true"/></a>
                </div>

                <div className="gvb-contact-grid">
                    <section className="gvb-contact-panel gvb-contact-form-panel" aria-labelledby="enquiry-title">
                        <h2 id="enquiry-title">Send a project enquiry</h2>
                        <p className="gvb-contact-intro">Use the form for new projects. Fields marked with an asterisk are required.</p>
                        <noscript><p>This form needs JavaScript. Please email <a href={`mailto:${contactChannels.email}`}>{contactChannels.email}</a> instead.</p></noscript>
                        {submissionError && (
                            <div role="alert" className="gvb-contact-notice">
                                <p>{submissionError}</p>
                                <div className="gvb-contact-notice-links">
                                    {fallbackUrl && <a href={fallbackUrl} target="_blank" rel="noopener noreferrer"><WhatsAppIcon width="18" height="18" />Open WhatsApp with your draft</a>}
                                    <a href={`mailto:${contactChannels.email}`}>Email us directly</a>
                                </div>
                            </div>
                        )}
                        {successMessage ? (
                            <div role="status" className="gvb-contact-notice">
                                <p>{successMessage}</p>
                                <button type="button" className="gvb-contact-text-button" onClick={()=>setSuccessMessage("")}>Send another enquiry</button>
                            </div>
                        ) : (
                            <form method="post" action="/api/contact" onChange={markStarted} onSubmit={event=>void handleSubmit(onSubmit,()=>reportWebsiteAction("enquiry_attempted"))(event)} className="gvb-contact-form">
                                <div className="gvb-contact-trap" aria-hidden="true"><label htmlFor="website">Leave this field empty</label><input id="website" tabIndex={-1} autoComplete="off" {...register("website")} /></div>
                                <div className="gvb-contact-fields">
                                    <div>
                                        <label htmlFor="name">Full name *</label>
                                        <input id="name" required aria-invalid={!!errors.name} aria-describedby={errors.name?"name-error":undefined}
                                            maxLength={120} autoComplete="name" {...register("name")} placeholder="Your full name" />
                                        {errors.name && <p id="name-error" role="alert" className="gvb-contact-field-error">{errors.name.message}</p>}
                                    </div>
                                    <div>
                                        <label htmlFor="email">Email address *</label>
                                        <input id="email" required aria-invalid={!!errors.email} aria-describedby={errors.email?"email-error":undefined}
                                            maxLength={254} autoComplete="email" {...register("email")} type="email" placeholder="you@example.com" />
                                        {errors.email && <p id="email-error" role="alert" className="gvb-contact-field-error">{errors.email.message}</p>}
                                    </div>
                                    <div>
                                        <label htmlFor="phone">Phone <span>(optional)</span></label>
                                        <input id="phone" type="tel" maxLength={30} autoComplete="tel" {...register("phone")}
                                            aria-invalid={!!errors.phone} aria-describedby={errors.phone?"phone-error":undefined} placeholder="Your phone number" />
                                        {errors.phone && <p id="phone-error" role="alert" className="gvb-contact-field-error">{errors.phone.message}</p>}
                                    </div>
                                    <div>
                                        <label htmlFor="service">Area of work *</label>
                                        <select id="service" required aria-invalid={!!errors.service} aria-describedby={errors.service?"service-error":undefined} {...register("service")}>
                                            {enquiryChoices.map(([value,label])=><option key={value} value={value}>{label}</option>)}
                                        </select>
                                        {errors.service && <p id="service-error" role="alert" className="gvb-contact-field-error">{errors.service.message}</p>}
                                    </div>
                                </div>
                                <div>
                                    <label htmlFor="message">What are you working on? *</label>
                                    <textarea id="message" required aria-invalid={!!errors.message} aria-describedby={errors.message?"message-error":undefined}
                                        maxLength={5000} {...register("message")} rows={5} placeholder="What happens today, and what would you like to change?" />
                                    {errors.message && <p id="message-error" role="alert" className="gvb-contact-field-error">{errors.message.message}</p>}
                                </div>
                                <div className="gvb-contact-form-end">
                                    <button type="submit" className="gvb-contact-submit" disabled={isSubmitting}>
                                        {isSubmitting ? "Sending…" : "Send enquiry"}<ArrowRight size={17} aria-hidden="true" />
                                    </button>
                                    <p>We use your details to reply. Please don’t include confidential information. <Link href="/privacy">Privacy notice</Link>.</p>
                                </div>
                            </form>
                        )}
                    </section>
                    <aside className="gvb-contact-panel gvb-contact-direct" aria-labelledby="direct-contact-title">
                        <h2 id="direct-contact-title">Contact us directly</h2>
                        <p className="gvb-contact-intro">Chat for a quick question, or email us if you have documents to share.</p>
                        <div className="gvb-contact-channels">
                            <InfoRow icon={WhatsAppIcon} title="WhatsApp" detail="Chat on WhatsApp" href={contactChannels.whatsapp} featured />
                            <InfoRow icon={Mail} title="Email" detail={contactChannels.email} href={`mailto:${contactChannels.email}`} />
                            <InfoRow icon={Phone} title="Phone" detail={contactChannels.phone} href={contactChannels.tel} />
                        </div>
                        <div className="gvb-contact-location"><MapPin size={18} aria-hidden="true"/><div><strong>Based in Andhra Pradesh</strong><p>Madanapalle, India</p></div></div>
                    </aside>
                </div>
            </section>
        </div>
    );
}

function InfoRow({ icon: Icon, title, detail, href, featured = false }: { icon: React.ComponentType<React.SVGProps<SVGSVGElement>>, title: string, detail: string, href: string, featured?: boolean }) {
    const external = href === contactChannels.whatsapp;
    return (
        <a className={`gvb-contact-channel${featured ? " gvb-contact-channel-featured" : ""}`} href={href}
            target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}>
            <span className="gvb-contact-icon"><Icon width="23" height="23" aria-hidden="true" /></span>
            <span className="gvb-contact-channel-text"><span>{title}</span><strong>{detail}</strong></span>
            {external ? <ArrowUpRight size={17} aria-hidden="true"/> : <ArrowRight size={17} aria-hidden="true"/>}
        </a>
    );
}
