import Layout from "@/components/Layout";
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from 'react-toastify';
import {
    FiCheck,
    FiX,
    FiClock,
    FiUser,
    FiAlertCircle,
    FiCheckCircle,
} from "react-icons/fi";

const getPriorityColor = (priority) => {
    switch (priority) {
        case "Critical": return "bg-red-500 text-white";
        case "High": return "bg-orange-500 text-white";
        case "Medium": return "bg-cyan-500 text-black";
        case "Low": return "bg-gray-500 text-white";
        default: return "bg-gray-500 text-white";
    }
};

export default function ApproveRequests() {
    const router = useRouter();
    const [user, setUser] = useState(null);
    const [isLoaded, setIsLoaded] = useState(false);
    const [requests, setRequests] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [processingId, setProcessingId] = useState(null);

    // --- Auth Check ---
    useEffect(() => {
        const checkSession = () => {
            try {
                const storedSession = localStorage.getItem("ticketing_session");
                if (!storedSession) {
                    router.replace("/");
                } else {
                    const parsedUser = JSON.parse(storedSession).user;
                    if (parsedUser.role !== 'admin') {
                        router.replace("/dashboard"); // Redirect non-admins
                    } else {
                        setUser(parsedUser);
                        setIsLoaded(true);
                    }
                }
            } catch (e) {
                router.replace("/");
            }
        };
        checkSession();
    }, [router]);

    // --- Fetch Requests ---
    const fetchRequests = async () => {
        try {
            const res = await fetch('/api/requests/list');
            if (res.ok) {
                const data = await res.json();
                setRequests(data.data);
            }
        } catch (error) {
            console.error("Failed to load requests", error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (isLoaded) fetchRequests();
    }, [isLoaded]);

    const handleApprove = async (requestId) => {
        setProcessingId(requestId);

        try {
            const res = await fetch('/api/requests/approve', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ requestId }),
            });
            const data = await res.json();

            if (res.ok) {
                toast.success('Request approved successfully!');
                setRequests(requests.filter(r => r._id !== requestId));
            } else {
                toast.error(data.message || 'Failed to approve');
            }
        } catch (error) {
            toast.error('Server error during approval');
        } finally {
            setProcessingId(null);
        }
    };

    if (!isLoaded) return null;

    return (
        <Layout title="Approve Requests | Ticketing System">
            <div className="space-y-8">
                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col gap-1 mb-2"
                >
                    <h1 className="text-3xl font-bold tracking-tight text-white">Approve Requests</h1>
                    <p className="text-gray-400">Review and approve pending ticket requests from users.</p>
                </motion.div>

                {/* List */}
                <div className="grid gap-4 pt-4">
                    {isLoading ? (
                        <div className="text-center text-gray-400 py-20 flex flex-col items-center gap-4">
                            <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
                            <p className="font-medium">Loading requests...</p>
                        </div>
                    ) : requests.length === 0 ? (
                        <div className="text-center text-gray-400 py-20 bg-zinc-900/30 rounded-3xl border border-white/5 backdrop-blur-md">
                            <div className="mx-auto w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center mb-4">
                                <FiCheckCircle className="text-3xl text-green-500/50" />
                            </div>
                            <h3 className="text-lg font-bold text-white mb-1">Queue Empty</h3>
                            <p className="text-sm text-gray-500">All caught up! No pending requests.</p>
                        </div>
                    ) : (
                        requests.map((req, idx) => (
                            <motion.div
                                key={req._id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: idx * 0.05 }}
                                className="group relative overflow-hidden rounded-2xl border border-white/5 bg-zinc-900/50 p-5 sm:p-6 backdrop-blur-md transition-all hover:border-white/10 hover:bg-zinc-900/80 active:scale-[0.99] shadow-lg"
                            >
                                <div className="flex flex-col gap-5">
                                    {/* Top Row: Meta Tags */}
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className={`rounded-lg px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${getPriorityColor('Medium')} bg-opacity-20`}>
                                            Medium
                                        </span>
                                        <span className="rounded-lg bg-zinc-800 px-2 py-0.5 text-[10px] font-bold text-gray-400 uppercase tracking-widest">{req.department}</span>
                                        <span className="ml-auto text-[10px] text-gray-500 flex items-center gap-1.5 font-medium whitespace-nowrap">
                                            <FiClock className="text-gray-600" /> {new Date(req.createdAt).toLocaleDateString()}
                                        </span>
                                    </div>

                                    {/* Middle Section: Subject & Description */}
                                    <div className="space-y-2">
                                        <h3 className="text-base sm:text-lg font-bold text-white group-hover:text-blue-400 transition-colors leading-snug">
                                            {req.subject}
                                        </h3>
                                        <p className="text-gray-400 text-sm leading-relaxed line-clamp-3 sm:line-clamp-none">
                                            {req.description}
                                        </p>
                                    </div>

                                    {/* Bottom Row: Requester & Actions */}
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-white/5">
                                        <div className="flex items-center gap-2.5">
                                            <div className="h-8 w-8 rounded-full bg-zinc-800 flex items-center justify-center text-[10px] font-bold text-gray-400 border border-white/5">
                                                {req.requestedBy?.username?.charAt(0).toUpperCase() || '?'}
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="text-[10px] text-gray-500 uppercase tracking-tighter">Requested by</span>
                                                <span className="text-xs text-gray-300 font-semibold">{req.requestedBy?.username || 'Unknown'}</span>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-3 w-full sm:w-auto">
                                            <button
                                                onClick={() => handleApprove(req._id)}
                                                disabled={processingId === req._id}
                                                className="flex-1 sm:flex-none flex items-center justify-center gap-2 rounded-xl bg-green-500/10 px-6 py-2.5 text-sm font-bold text-green-400 transition-all hover:bg-green-500/20 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed shadow-inner"
                                            >
                                                {processingId === req._id ? (
                                                    <div className="flex items-center gap-2">
                                                        <div className="h-3 w-3 animate-spin rounded-full border border-green-400 border-t-transparent" />
                                                        <span>Approving</span>
                                                    </div>
                                                ) : (
                                                    <>
                                                        <FiCheck /> Approve Request
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                {/* Subtle side accent for unread feel */}
                                <div className="absolute left-0 top-0 bottom-0 w-1 bg-blue-500/20" />
                            </motion.div>
                        ))
                    )}
                </div>
            </div>
        </Layout>
    );
}
