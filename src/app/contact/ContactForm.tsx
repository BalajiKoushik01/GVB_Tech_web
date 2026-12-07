"use client";

import { motion } from "framer-motion";
import { GlassCard } from "@/components/ui/GlassCard";
import { Button } from "@/components/ui/Button";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { MapPin, Phone, Mail, Clock } from "lucide-react";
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
            const whatsappUrl = `https://wa.me/919381958045?text=${encodedText}`;
            setSubmissionError("The form did not send. Your draft is still here. You can retry, or choose another contact method below.");
            setFallbackUrl(whatsappUrl);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="gvb-contact-editorial pt-20 md:pt-24 pb-16 min-h-screen relative overflow-hidden">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-gvb-blue/5 rounded-full blur-[150px] pointer-events-none" />

            <section className="px-6 py-12 md:py-16 text-center">
                <motion.h1
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-4xl sm:text-5xl md:text-7xl lg:text-[6rem] font-black mb-4 md:mb-6 tracking-tighter text-white uppercase leading-none"
                >
                    Discuss your <span className="text-gradient">project</span>
                </motion.h1>
                <motion.p
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="text-base md:text-xl text-white/70 max-w-2xl mx-auto mb-10 md:mb-16 font-bold"
                >
                    Tell us what needs to improve. A short description is enough to start a conversation about software, automation, AI or analytics. No formal specification is required.
                </motion.p>

                <div className="max-w-6xl mx-auto grid lg:grid-cols-5 gap-12 text-left relative z-10">

                    {/* Project enquiry form */}
                    <motion.div
                        initial={{ opacity: 0, x: 30 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.3 }}
                        className="lg:col-span-3"
                    >
                        <GlassCard hoverEffect={false} className="p-6 md:p-10 !bg-white/5 backdrop-blur-3xl border-white/10">
                            <h2 className="text-2xl md:text-3xl font-bold mb-3">Send a project enquiry</h2><p className="text-white/75 text-sm mb-6">Name, email and a short message are all we need to get started. Phone is optional.</p><noscript><p className="mb-4">This form needs JavaScript. Please email <a href="mailto:info@gvbtech.in" className="underline">info@gvbtech.in</a> instead.</p></noscript>

                            {submissionError && <div role="alert" className="mb-5 text-amber-200 border border-amber-400/30 rounded-md p-4"><p>{submissionError}</p>{fallbackUrl && <a href={fallbackUrl} target="_blank" rel="noopener noreferrer" className="inline-flex mt-3 text-white underline underline-offset-4">Open WhatsApp with your draft (optional)</a>}<a href="mailto:info@gvbtech.in" className="inline-flex mt-3 ml-4 text-white underline underline-offset-4">Email us directly</a></div>}
                            {successMessage ? (
                                <div role="status" className="p-6 bg-green-500/10 border border-green-500/20 rounded-2xl text-green-600 dark:text-green-400 font-medium text-lg text-center">
                                    {successMessage}<button type="button" className="block mx-auto mt-4 underline text-white" onClick={()=>setSuccessMessage("")}>Send another enquiry</button>
                                </div>
                            ) : (
                                <form method="post" action="/api/contact" onChange={markStarted} onSubmit={event=>void handleSubmit(onSubmit,()=>reportWebsiteAction("enquiry_attempted"))(event)} className="space-y-6">
                                    <div className="absolute -left-[10000px]" aria-hidden="true"><label htmlFor="website">Leave this field empty</label><input id="website" tabIndex={-1} autoComplete="off" {...register("website")} /></div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-2">
                                            <label htmlFor="name" className="text-[10px] font-black text-white/40 uppercase tracking-widest block">Full Name *</label>
                                            <input
                                                id="name" required aria-invalid={!!errors.name} aria-describedby={errors.name?"name-error":undefined}
                                                maxLength={120} autoComplete="name"
                                                {...register("name")}
                                                className={`w-full bg-white/5 backdrop-blur-md border ${errors.name ? 'border-red-500' : 'border-white/10'} shadow-inner rounded-xl px-4 py-3.5 text-sm text-white placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-gvb-cyan/50 focus:bg-white/8 transition-all`}
                                                placeholder="Enter full name"
                                            />
                                            {errors.name && <p id="name-error" role="alert" className="text-red-400 text-xs mt-1 font-bold">{errors.name.message}</p>}
                                        </div>
                                        <div className="space-y-2">
                                            <label htmlFor="email" className="text-[10px] font-black text-white/40 uppercase tracking-widest block">Email Address *</label>
                                            <input
                                                id="email" required aria-invalid={!!errors.email} aria-describedby={errors.email?"email-error":undefined}
                                                maxLength={254} autoComplete="email"
                                                {...register("email")}
                                                type="email"
                                                className={`w-full bg-white/5 backdrop-blur-md border ${errors.email ? 'border-red-500' : 'border-white/10'} shadow-inner rounded-xl px-4 py-3.5 text-sm text-white placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-gvb-cyan/50 focus:bg-white/8 transition-all`}
                                                placeholder="Enter email address"
                                            />
                                            {errors.email && <p id="email-error" role="alert" className="text-red-400 text-xs mt-1 font-bold">{errors.email.message}</p>}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-2">
                                            <label htmlFor="phone" className="text-[10px] font-black text-white/40 uppercase tracking-widest block">Phone Number (optional)</label>
                                            <input
                                                id="phone"
                                                type="tel" maxLength={30} autoComplete="tel"
                                                {...register("phone")}
                                                className="w-full bg-white/5 backdrop-blur-md border border-white/10 shadow-inner rounded-xl px-4 py-3.5 text-sm text-white placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-gvb-cyan/50 focus:bg-white/8 transition-all"
                                                placeholder="Enter phone number"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label htmlFor="service" className="text-[10px] font-black text-white/40 uppercase tracking-widest block">Area of work</label>
                                            <select
                                                id="service" required aria-invalid={!!errors.service} aria-describedby={errors.service?"service-error":undefined}
                                                {...register("service")}
                                                className={`w-full bg-[#020617] backdrop-blur-md border ${errors.service ? 'border-red-500' : 'border-white/10'} shadow-inner rounded-xl px-4 py-3.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-gvb-cyan/50 transition-all appearance-none cursor-pointer`}
                                            >
                                                {enquiryChoices.map(([value,label])=><option key={value} value={value}>{label}</option>)}
                                            </select>
                                            {errors.service && <p id="service-error" role="alert" className="text-red-400 text-xs mt-1 font-bold">{errors.service.message}</p>}
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <label htmlFor="message" className="text-[10px] font-black text-white/40 uppercase tracking-widest block">Your Message *</label>
                                        <textarea
                                            id="message" required aria-invalid={!!errors.message} aria-describedby={errors.message?"message-error":undefined}
                                            maxLength={5000}
                                            {...register("message")}
                                            rows={5}
                                            className={`w-full bg-white/5 backdrop-blur-md border ${errors.message ? 'border-red-500' : 'border-white/10'} shadow-inner rounded-xl px-4 py-3.5 text-sm text-white placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-gvb-cyan/50 focus:bg-white/8 transition-all resize-y`}
                                            placeholder="What are people doing today? Where does it slow down? What would a useful improvement look like?"
                                        />
                                        {errors.message && <p id="message-error" role="alert" className="text-red-400 text-xs mt-1 font-bold">{errors.message.message}</p>}
                                    </div>

                                    <p className="text-sm text-white/55 leading-relaxed">Your details are used to review and respond to your enquiry. Please do not share confidential information. <Link href="/privacy" className="underline underline-offset-4">Privacy notice</Link>.</p>
                                    <Button type="submit" size="lg" className="h-14 w-full sm:w-auto px-8 bg-white text-black hover:bg-white/90 border-none font-black uppercase tracking-widest shadow-2xl" disabled={isSubmitting}>
                                        {isSubmitting ? "Sending..." : "Send enquiry"}
                                    </Button>
                                </form>
                            )}
                        </GlassCard>
                    </motion.div>
                    {/* Contact details and practical enquiry guidance */}
                    <motion.div
                        initial={{ opacity: 0, x: -30 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.2 }}
                        className="lg:col-span-2 space-y-8"
                    >
                        <GlassCard hoverEffect={false} className="p-6 md:p-8 h-full !bg-white/5 backdrop-blur-3xl border-white/10">
                            <h2 className="text-xl md:text-2xl font-bold mb-6 md:mb-8">Prefer to contact us directly?</h2>

                            <div className="space-y-6">
                                <InfoRow icon={MapPin} title="Headquarters" detail="Madanapalle, Andhra Pradesh" />
                                <InfoRow icon={Mail} title="Email Address" detail="info@gvbtech.in" href="mailto:info@gvbtech.in" />
                                <InfoRow icon={Phone} title="Phone" detail="+91 9381958045" href="tel:+919381958045" />
                                <InfoRow icon={Phone} title="WhatsApp" detail="Chat on WhatsApp" href="https://wa.me/919381958045" />
                                <div className="gvb-contact-context"><Clock size={18}/><p>Email is the best way to share project context. Include what is happening today and what needs to change.</p></div>
                            </div>
                        </GlassCard>
                    </motion.div>

                </div>
            </section>
        </div>
    );
}

function InfoRow({ icon: Icon, title, detail, href }: { icon: React.ComponentType<React.SVGProps<SVGSVGElement>>, title: string, detail: string, href?: string }) {
    return (
        <div className="flex items-start space-x-4">
            <div className="w-10 h-10 rounded-full bg-gvb-cyan/10 text-gvb-cyan flex items-center justify-center flex-shrink-0 border border-gvb-cyan/20">
                <Icon className="w-5 h-5" />
            </div>
            <div>
                <h4 className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] mb-1">{title}</h4>
                {href ? <a href={href} className="text-white font-semibold text-base md:text-lg break-words underline underline-offset-4 hover:text-sky-200">{detail}</a> : <p className="text-white font-semibold text-base md:text-lg break-words">{detail}</p>}
            </div>
        </div>
    );
}
