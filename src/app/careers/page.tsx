"use client";

import { motion } from "framer-motion";
import { GlassCard } from "@/components/ui/GlassCard";
import { Button } from "@/components/ui/Button";
import { Rocket, Brain, Code2, Shield, ArrowRight, Zap, Target, Star } from "lucide-react";
import Link from "next/link";

const areasOfInterest = [
    {
        title: "Automation & systems engineering",
        dept: "Software & Automation",
        type: "Area of interest",
        icon: Target,
        desc: "Design and implement workflow automation engines, background task processors, and API integrations."
    },
    {
        title: "Full-stack development",
        dept: "Web & App Platforms",
        type: "Area of interest",
        icon: Code2,
        desc: "Build modern web applications with Next.js, React, and real-time data visualization consoles."
    },
    {
        title: "Applied AI & data engineering",
        dept: "Data & AI Systems",
        type: "Area of interest",
        icon: Brain,
        desc: "Explore computer vision, data preparation, analytical pipelines and practical model evaluation."
    }
];

export default function CareersPage() {
    return (
        <div className="gvb-careers-editorial min-h-[100dvh] pt-16 md:pt-24 pb-20 relative">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                {/* Hero */}
                <div className="text-center mb-24">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="inline-block px-4 py-1.5 rounded-full bg-[var(--gvb-panel)] border border-[var(--gvb-line)] text-[color:var(--gvb-accent-light)] text-xs font-black uppercase tracking-[0.2em] mb-6"
                    >
                        BUILD WITH GVB TECH
                    </motion.div>
                    <motion.h1
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                        className="text-5xl md:text-6xl lg:text-7xl font-black mb-8 tracking-tighter text-white uppercase"
                    >
                        Work on <span className="text-gradient">practical problems</span>
                    </motion.h1>
                    <motion.p
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        className="text-xl md:text-2xl text-white/60 max-w-3xl mx-auto font-bold tracking-tight"
                    >
                        We welcome introductions from people who enjoy solving real technical problems. Share a portfolio, a project or a short example of how you approached a problem. The areas below describe interests, not confirmed vacancies.
                    </motion.p>
                </div>

                {/* Culture Section */}
                <section className="mb-32">
                    <div className="grid md:grid-cols-2 gap-16 items-center">
                        <motion.div
                            initial={{ opacity: 0, x: -30 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                        >
                            <h2 className="text-4xl font-black mb-8 text-white uppercase tracking-tighter">Our <span className="text-[color:var(--gvb-accent-light)]">Engineering</span> Culture</h2>
                            <div className="space-y-6">
                                <CultureItem 
                                    icon={Zap} 
                                    title="Thoughtful engineering" 
                                    desc="We value clear reasoning, reproducible results and systems that can be understood and maintained." 
                                />
                                <CultureItem 
                                    icon={Shield} 
                                    title="Clear responsibility" 
                                    desc="We believe in taking responsibility for decisions, documenting trade-offs and learning from how software performs in use." 
                                />
                                <CultureItem 
                                    icon={Star} 
                                    title="Continual learning" 
                                    desc="We make room for reading, prototyping and testing ideas. The right tool matters more than the newest tool." 
                                />
                            </div>
                        </motion.div>
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            whileInView={{ opacity: 1, scale: 1 }}
                            viewport={{ once: true }}
                            className="relative aspect-square rounded-[3rem] overflow-hidden border border-white/10 shadow-2xl"
                        >
                            <div className="absolute inset-0 bg-gradient-to-br from-[var(--gvb-blue)]/20 to-transparent z-10" />
                            <div className="absolute inset-0 flex items-center justify-center">
                                <Rocket className="w-32 h-32 text-[color:var(--gvb-accent-light)] animate-pulse" />
                            </div>
                        </motion.div>
                    </div>
                </section>

                {/* How we get to know people */}
                <section className="mb-32 py-24 border-y border-white/5">
                    <h2 className="text-4xl font-black mb-16 text-white text-center uppercase tracking-tighter">How we <span className="text-gradient">review interest</span></h2>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                        <ProcessNode step="01" title="Portfolio Review" desc="We review relevant projects, experience and examples of your work." />
                        <ProcessNode step="02" title="Technical Deep-Dive" desc="We may discuss how you approach a problem, the choices you made and what you learned." />
                        <ProcessNode step="03" title="Values Alignment" desc="Direct conversation on engineering rigor, ownership, and mindset." />
                        <ProcessNode step="04" title="Opportunity discussion" desc="If an appropriate opportunity exists, we discuss scope, expectations and next steps." />
                    </div>
                </section>

                {/* Disciplines we work in; not advertised vacancies */}
                <div className="grid md:grid-cols-3 gap-8 mb-24">
                    {areasOfInterest.map((pos, i) => (
                        <motion.div
                            key={pos.title}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: i * 0.1 }}
                        >
                            <GlassCard hoverEffect={true} className="h-full flex flex-col p-8 !bg-white/5 backdrop-blur-3xl border-white/10">
                                <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center mb-6 text-[color:var(--gvb-accent-light)]">
                                    <pos.icon className="w-6 h-6" />
                                </div>
                                <h3 className="text-2xl font-black mb-2 text-white uppercase tracking-tight">{pos.title}</h3>
                                <p className="text-[color:var(--gvb-accent-light)] text-xs font-black mb-4 uppercase tracking-widest">{pos.dept} • {pos.type}</p>
                                <p className="text-white/60 font-bold mb-8 flex-grow">{pos.desc}</p>
                                <Link href="/contact" className="group flex items-center gap-2 text-white font-black uppercase text-sm tracking-widest hover:text-[color:var(--gvb-accent-light)] transition-colors">
                                    Introduce yourself <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                </Link>
                            </GlassCard>
                        </motion.div>
                    ))}
                </div>

                {/* CTA */}
                <div className="liquid-glass p-12 md:p-20 text-center rounded-[4rem] relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-r from-[var(--gvb-blue)]/10 to-[var(--gvb-panel)] opacity-50" />
                    <div className="relative z-10">
                        <h2 className="text-3xl md:text-5xl font-black mb-8 text-white uppercase tracking-tighter">Have relevant work to share?</h2>
                        <p className="text-xl text-white/60 mb-10 max-w-2xl mx-auto font-bold">Interested in working on practical engineering problems? Share what you have built and the kind of work you would like to pursue. This is an expression of interest, not a confirmed vacancy.</p>
                        <Link href="/contact">
                            <Button size="lg" className="px-16 h-16 rounded-3xl">Share an introduction</Button>
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}

function CultureItem({ icon: Icon, title, desc }: { icon: React.ComponentType<{ className?: string }>, title: string, desc: string }) {
    return (
        <div className="flex gap-6">
            <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center shrink-0 text-[color:var(--gvb-accent-light)]">
                <Icon className="w-6 h-6" />
            </div>
            <div>
                <h4 className="text-xl font-bold text-white mb-2 uppercase tracking-tight">{title}</h4>
                <p className="text-white/60 font-bold leading-relaxed">{desc}</p>
            </div>
        </div>
    );
}

function ProcessNode({ step, title, desc }: { step: string, title: string, desc: string }) {
    return (
        <div className="relative p-8 rounded-[2rem] bg-white/5 border border-white/10">
            <span className="text-4xl font-black text-white/10 mb-6 block tracking-tighter">{step}</span>
            <h4 className="text-lg font-bold text-white mb-3 uppercase tracking-tight">{title}</h4>
            <p className="text-white/50 text-sm font-bold leading-relaxed">{desc}</p>
        </div>
    );
}
