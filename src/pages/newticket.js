import Layout from "@/components/Layout";
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from 'react-toastify';
import {
    FiSend,
    FiX,
    FiAlertCircle,
    FiFileText,
    FiType,
    FiFlag,
    FiLayers,
    FiAlignLeft,
} from "react-icons/fi";

const TICKET_TYPES = ["Service Request", "Incident", "Task", "Change Request"];
const PRIORITIES = ["Low", "Medium", "High", "Critical"];
const DEPARTMENTS = ["IT", "Operations", "Social Media", "HR"];

export default function NewTicket() {
    const router = useRouter();
    const [user, setUser] = useState(null);
    const [isLoaded, setIsLoaded] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Form State
    const [formData, setFormData] = useState({
        subject: "",
        type: TICKET_TYPES[0],
        priority: PRIORITIES[1], // Medium default
        department: DEPARTMENTS[0],
        description: "",
    });

    const [errors, setErrors] = useState({});

    // --- Auth Check ---
    useEffect(() => {
        const checkSession = () => {
            try {
                const storedSession = localStorage.getItem("ticketing_session");
                if (!storedSession) {
                    router.replace("/");
                } else {
                    setUser(JSON.parse(storedSession).user);
                    setIsLoaded(true);
                }
            } catch (e) {
                router.replace("/");
            }
        };
        checkSession();
    }, [router]);

    // --- Form Handlers ---
    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        if (errors[e.target.name]) {
            setErrors({ ...errors, [e.target.name]: null });
        }
    };

    const validate = () => {
        const newErrors = {};
        if (!formData.subject.trim()) newErrors.subject = "Subject is required";
        if (!formData.description.trim()) newErrors.description = "Description is required";
        return newErrors;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const validationErrors = validate();
        if (Object.keys(validationErrors).length > 0) {
            setErrors(validationErrors);
            return;
        }

        setIsSubmitting(true);

        try {
            const res = await fetch("/api/requests/create", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(formData),
            });

            const data = await res.json();

            if (res.ok) {
                toast.success("Ticket submitted successfully!");
                router.push("/dashboard");
            } else {
                if (res.status === 401) {
                    localStorage.removeItem("ticketing_session");
                    router.push("/");
                    return;
                }
                setErrors({ ...errors, form: data.message || "Failed to create ticket" });
                toast.error(data.message || "Failed to create ticket");
            }
        } catch (err) {
            console.error(err);
            setErrors({ ...errors, form: "Network error occurred" });
            toast.error("Network error occurred");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!isLoaded) return null;

    return (
        <Layout title="New Ticket | Ticketing System">
            <div className="flex justify-center">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="w-full max-w-2xl"
                >
                    {/* Header */}
                    <div className="mb-8 text-center sm:text-left">
                        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Create New Ticket</h1>
                        <p className="text-sm sm:text-base text-gray-400">Submit a new request to the support team</p>
                    </div>

                    {/* Form Card */}
                    <div className="rounded-3xl border border-white/5 bg-zinc-900/40 p-6 backdrop-blur-xl sm:p-10 shadow-2xl relative overflow-hidden">
                        {/* Subtle Background Glow */}
                        <div className="absolute -top-24 -right-24 h-48 w-48 bg-blue-500/10 blur-[100px] pointer-events-none" />

                        <form onSubmit={handleSubmit} className="relative space-y-8">

                            {/* Subject */}
                            <div className="space-y-3">
                                <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-gray-500">
                                    <FiFileText className="text-blue-500/50" /> Subject
                                </label>
                                <input
                                    type="text"
                                    name="subject"
                                    value={formData.subject}
                                    onChange={handleChange}
                                    placeholder="What's the issue?"
                                    className={`w-full rounded-2xl border bg-black/40 px-5 py-3.5 text-white placeholder-gray-600 outline-none transition-all focus:bg-black/60 shadow-inner ${errors.subject ? "border-red-500/30 focus:border-red-500/50" : "border-white/5 focus:border-blue-500/30"
                                        }`}
                                />
                                {errors.subject && (
                                    <p className="text-[10px] font-bold text-red-400 uppercase tracking-tight ml-1">{errors.subject}</p>
                                )}
                            </div>

                            <div className="grid gap-6 sm:grid-cols-2">
                                {/* Type */}
                                <div className="space-y-3">
                                    <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-gray-500">
                                        <FiType className="text-purple-500/50" /> Type
                                    </label>
                                    <div className="relative group">
                                        <select
                                            name="type"
                                            value={formData.type}
                                            onChange={handleChange}
                                            className="w-full appearance-none rounded-2xl border border-white/5 bg-black/40 px-5 py-3.5 text-white outline-none transition-all group-hover:border-white/10 focus:border-blue-500/30 focus:bg-black/60 shadow-inner"
                                        >
                                            {TICKET_TYPES.map(t => <option key={t} value={t} className="bg-zinc-900">{t}</option>)}
                                        </select>
                                        <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-600">
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
                                        </div>
                                    </div>
                                </div>

                                {/* Priority */}
                                <div className="space-y-3">
                                    <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-gray-500">
                                        <FiFlag className="text-orange-500/50" /> Priority
                                    </label>
                                    <div className="relative group">
                                        <select
                                            name="priority"
                                            value={formData.priority}
                                            onChange={handleChange}
                                            className="w-full appearance-none rounded-2xl border border-white/5 bg-black/40 px-5 py-3.5 text-white outline-none transition-all group-hover:border-white/10 focus:border-blue-500/30 focus:bg-black/60 shadow-inner"
                                        >
                                            {PRIORITIES.map(p => <option key={p} value={p} className="bg-zinc-900">{p}</option>)}
                                        </select>
                                        <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-600">
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Department */}
                            <div className="space-y-3">
                                <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-gray-500">
                                    <FiLayers className="text-green-500/50" /> Department
                                </label>
                                <div className="relative group">
                                    <select
                                        name="department"
                                        value={formData.department}
                                        onChange={handleChange}
                                        className="w-full appearance-none rounded-2xl border border-white/5 bg-black/40 px-5 py-3.5 text-white outline-none transition-all group-hover:border-white/10 focus:border-blue-500/30 focus:bg-black/60 shadow-inner"
                                    >
                                        {DEPARTMENTS.map(d => <option key={d} value={d} className="bg-zinc-900">{d}</option>)}
                                    </select>
                                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-600">
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
                                    </div>
                                </div>
                            </div>

                            {/* Description */}
                            <div className="space-y-3">
                                <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-gray-500">
                                    <FiAlignLeft className="text-gray-500/50" /> Description
                                </label>
                                <textarea
                                    name="description"
                                    value={formData.description}
                                    onChange={handleChange}
                                    rows={5}
                                    placeholder="Tell us more about the issue..."
                                    className={`w-full resize-none rounded-2xl border bg-black/40 px-5 py-4 text-white placeholder-gray-600 outline-none transition-all focus:bg-black/60 shadow-inner ${errors.description ? "border-red-500/30 focus:border-red-500/50" : "border-white/5 focus:border-blue-500/30"
                                        }`}
                                />
                                {errors.description && (
                                    <p className="text-[10px] font-bold text-red-400 uppercase tracking-tight ml-1">{errors.description}</p>
                                )}
                            </div>

                            {/* Form Level Error */}
                            {errors.form && (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    className="rounded-2xl border border-red-500/20 bg-red-500/5 p-4 text-center text-xs font-bold uppercase tracking-wide text-red-400"
                                >
                                    <FiAlertCircle className="inline-block mr-2 text-sm" />
                                    {errors.form}
                                </motion.div>
                            )}

                            {/* Actions */}
                            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-8 border-t border-white/5">
                                <button
                                    type="button"
                                    onClick={() => router.back()}
                                    className="w-full sm:w-auto order-2 sm:order-1 rounded-2xl px-8 py-3.5 text-sm font-bold text-gray-500 transition-all hover:bg-white/5 hover:text-white active:scale-95"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="w-full sm:w-auto order-1 sm:order-2 flex items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 px-10 py-3.5 text-sm font-bold text-white shadow-xl shadow-blue-500/20 transition-all hover:shadow-blue-500/40 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed group"
                                >
                                    {isSubmitting ? (
                                        <div className="flex items-center gap-3">
                                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                                            <span>Submitting</span>
                                        </div>
                                    ) : (
                                        <>
                                            Submit Ticket <FiSend className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                                        </>
                                    )}
                                </button>
                            </div>

                        </form>
                    </div>
                </motion.div>
            </div>
        </Layout>
    );
}
