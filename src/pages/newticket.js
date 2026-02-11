import Layout from "@/components/Layout";
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { motion, AnimatePresence } from "framer-motion";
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
                router.push("/dashboard");
            } else {
                if (res.status === 401) {
                    localStorage.removeItem("ticketing_session");
                    router.push("/");
                    return;
                }
                setErrors({ ...errors, form: data.message || "Failed to create ticket" });
            }
        } catch (err) {
            console.error(err);
            setErrors({ ...errors, form: "Network error occurred" });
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
                        <h1 className="text-3xl font-bold tracking-tight">Create New Ticket</h1>
                        <p className="text-gray-400">Submit a new request to the support team</p>
                    </div>

                    {/* Form Card */}
                    <div className="rounded-2xl border border-white/5 bg-zinc-900/50 p-6 backdrop-blur-md sm:p-8">
                        <form onSubmit={handleSubmit} className="space-y-6">

                            {/* Subject */}
                            <div className="space-y-2">
                                <label className="flex items-center gap-2 text-sm font-medium text-gray-300">
                                    <FiFileText className="text-blue-500" /> Subject
                                </label>
                                <input
                                    type="text"
                                    name="subject"
                                    value={formData.subject}
                                    onChange={handleChange}
                                    placeholder="Brief summary of the issue"
                                    className={`w-full rounded-xl border bg-black/20 px-4 py-3 text-white placeholder-gray-500 outline-none transition-all focus:bg-black/40 ${errors.subject ? "border-red-500/50 focus:border-red-500" : "border-white/10 focus:border-blue-500"
                                        }`}
                                />
                                {errors.subject && (
                                    <p className="text-xs text-red-500">{errors.subject}</p>
                                )}
                            </div>

                            <div className="grid gap-6 sm:grid-cols-2">
                                {/* Type */}
                                <div className="space-y-2">
                                    <label className="flex items-center gap-2 text-sm font-medium text-gray-300">
                                        <FiType className="text-purple-500" /> Type
                                    </label>
                                    <div className="relative">
                                        <select
                                            name="type"
                                            value={formData.type}
                                            onChange={handleChange}
                                            className="w-full appearance-none rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-white outline-none transition-all focus:border-blue-500 focus:bg-black/40"
                                        >
                                            {TICKET_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                                        </select>
                                    </div>
                                </div>

                                {/* Priority */}
                                <div className="space-y-2">
                                    <label className="flex items-center gap-2 text-sm font-medium text-gray-300">
                                        <FiFlag className="text-orange-500" /> Priority
                                    </label>
                                    <div className="relative">
                                        <select
                                            name="priority"
                                            value={formData.priority}
                                            onChange={handleChange}
                                            className="w-full appearance-none rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-white outline-none transition-all focus:border-blue-500 focus:bg-black/40"
                                        >
                                            {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
                                        </select>
                                    </div>
                                </div>
                            </div>

                            {/* Department */}
                            <div className="space-y-2">
                                <label className="flex items-center gap-2 text-sm font-medium text-gray-300">
                                    <FiLayers className="text-green-500" /> Department
                                </label>
                                <div className="relative">
                                    <select
                                        name="department"
                                        value={formData.department}
                                        onChange={handleChange}
                                        className="w-full appearance-none rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-white outline-none transition-all focus:border-blue-500 focus:bg-black/40"
                                    >
                                        {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                                    </select>
                                </div>
                            </div>

                            {/* Description */}
                            <div className="space-y-2">
                                <label className="flex items-center gap-2 text-sm font-medium text-gray-300">
                                    <FiAlignLeft className="text-gray-400" /> Description
                                </label>
                                <textarea
                                    name="description"
                                    value={formData.description}
                                    onChange={handleChange}
                                    rows={5}
                                    placeholder="Detailed explanation..."
                                    className={`w-full resize-none rounded-xl border bg-black/20 px-4 py-3 text-white placeholder-gray-500 outline-none transition-all focus:bg-black/40 ${errors.description ? "border-red-500/50 focus:border-red-500" : "border-white/10 focus:border-blue-500"
                                        }`}
                                />
                                {errors.description && (
                                    <p className="text-xs text-red-500">{errors.description}</p>
                                )}
                            </div>

                            {/* Form Level Error */}
                            {errors.form && (
                                <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-center text-sm text-red-400">
                                    <FiAlertCircle className="inline-block mr-2 text-lg" />
                                    {errors.form}
                                </div>
                            )}

                            {/* Actions */}
                            <div className="flex items-center justify-end gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={() => router.back()}
                                    className="rounded-xl px-5 py-2.5 text-sm font-medium text-gray-400 transition-colors hover:bg-white/5 hover:text-white"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white transition-all hover:bg-blue-500 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {isSubmitting ? (
                                        "Submitting..."
                                    ) : (
                                        <>
                                            Submit Ticket <FiSend />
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
