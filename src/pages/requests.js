import Layout from "@/components/Layout";
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { motion, AnimatePresence } from "framer-motion";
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
    const [message, setMessage] = useState({ type: '', text: '' });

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
        setMessage({ type: '', text: '' });

        try {
            const res = await fetch('/api/requests/approve', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ requestId }),
            });
            const data = await res.json();

            if (res.ok) {
                setMessage({ type: 'success', text: 'Request approved successfully!' });
                setRequests(requests.filter(r => r._id !== requestId));
            } else {
                setMessage({ type: 'error', text: data.message || 'Failed to approve' });
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'Server error during approval' });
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
                >
                    <h1 className="text-3xl font-bold tracking-tight">Approve Requests</h1>
                    <p className="text-gray-400">Review and approve pending ticket requests.</p>
                </motion.div>

                {/* Feedback Message */}
                <AnimatePresence>
                    {message.text && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className={`rounded-xl p-4 border ${message.type === 'success' ? 'bg-green-500/10 border-green-500/20 text-green-400' : 'bg-red-500/10 border-red-500/20 text-red-400'}`}
                        >
                            <div className="flex items-center gap-2">
                                {message.type === 'success' ? <FiCheckCircle /> : <FiAlertCircle />}
                                {message.text}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* List */}
                <div className="grid gap-4">
                    {isLoading ? (
                        <div className="text-center text-gray-400 py-10">Loading requests...</div>
                    ) : requests.length === 0 ? (
                        <div className="text-center text-gray-400 py-10 bg-white/5 rounded-2xl border border-white/5">
                            <FiCheckCircle className="mx-auto text-4xl mb-4 text-green-500/50" />
                            <p>All caught up! No pending requests.</p>
                        </div>
                    ) : (
                        requests.map((req, idx) => (
                            <motion.div
                                key={req._id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: idx * 0.05 }}
                                className="group relative overflow-hidden rounded-2xl border border-white/5 bg-zinc-900/50 p-6 backdrop-blur-md transition-all hover:border-white/10 hover:bg-zinc-900/80"
                            >
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                                    {/* Content */}
                                    <div className="space-y-2 flex-1">
                                        <div className="flex items-center gap-3">
                                            <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${getPriorityColor('Medium')} bg-opacity-20`}>
                                                Medium
                                            </span>
                                            <span className="text-xs text-mono text-gray-500 uppercase">{req.department}</span>
                                            <span className="text-xs text-gray-500 flex items-center gap-1">
                                                <FiClock /> {new Date(req.createdAt).toLocaleDateString()}
                                            </span>
                                        </div>
                                        <h3 className="text-xl font-semibold text-white group-hover:text-blue-400 transition-colors">
                                            {req.subject}
                                        </h3>
                                        <p className="text-gray-400 text-sm line-clamp-2 md:line-clamp-none">
                                            {req.description}
                                        </p>
                                        <div className="flex items-center gap-2 text-xs text-gray-500 pt-2">
                                            <FiUser /> Requested by: <span className="text-gray-300">{req.requestedBy?.username || 'Unknown'}</span>
                                        </div>
                                    </div>

                                    {/* Actions */}
                                    <div className="flex items-center gap-3 shrink-0">
                                        <button
                                            onClick={() => handleApprove(req._id)}
                                            disabled={processingId === req._id}
                                            className="flex items-center gap-2 rounded-xl bg-green-500/10 px-4 py-2 text-sm font-medium text-green-400 transition-colors hover:bg-green-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            {processingId === req._id ? (
                                                <span className="animate-pulse">Approving...</span>
                                            ) : (
                                                <>
                                                    <FiCheck /> Approve
                                                </>
                                            )}
                                        </button>

                                        {/* Future: Reject Button */}
                                        {/* 
                                        <button className="flex items-center gap-2 rounded-xl bg-red-500/10 px-4 py-2 text-sm font-medium text-red-400 transition-colors hover:bg-red-500/20">
                                            <FiX /> Reject
                                        </button> 
                                        */}
                                    </div>
                                </div>
                            </motion.div>
                        ))
                    )}
                </div>
            </div>
        </Layout>
    );
}
