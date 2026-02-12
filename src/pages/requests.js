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
    FiChevronDown,
} from "react-icons/fi";

const DEPARTMENTS = ["IT", "Operations", "Social Media", "HR"];
const PRIORITIES = ["Low", "Medium", "High", "Critical"];
// Exact users requested by the user
const TARGET_USERS = [
    'jit@digitalsafety.no',
    'bha@digitalsafety.no',
    'kal@digitalsafety.no',
    'swapnil@digitalsafety.no',
    'ole@digitalsafety.no',
    'teddy@digitalsafety.no',
    'terje@digitalsafety.no'
];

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
    const [users, setUsers] = useState([]); // List of potential assignees
    const [isLoading, setIsLoading] = useState(true);
    const [processingId, setProcessingId] = useState(null);

    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [formData, setFormData] = useState({
        department: DEPARTMENTS[0],
        assignee: '',
        priority: PRIORITIES[1]
    });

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
                        router.replace("/dashboard");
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

    // --- Fetch Data (Requests & Users) ---
    const fetchData = async () => {
        setIsLoading(true);
        try {
            const [reqRes, usersRes] = await Promise.all([
                fetch('/api/requests/list'),
                fetch('/api/users/list')
            ]);

            if (reqRes.ok) {
                const data = await reqRes.json();
                setRequests(data.data);
            }
            if (usersRes.ok) {
                const userData = await usersRes.json();
                // Filter users to ONLY show the hardcoded ones requested, but keep their DB IDs
                const filteredUsers = userData.data.filter(u =>
                    TARGET_USERS.includes(u.username)
                );
                setUsers(filteredUsers);
            }
        } catch (error) {
            console.error("Failed to load data", error);
            toast.error("Failed to load requests");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (isLoaded) fetchData();
    }, [isLoaded]);

    // --- Handlers ---

    const openApprovalModal = (req) => {
        setSelectedRequest(req);
        setFormData({
            department: req.department && DEPARTMENTS.includes(req.department) ? req.department : DEPARTMENTS[0],
            assignee: user?.id || '',
            priority: 'Medium'
        });
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setSelectedRequest(null);
    };

    const confirmApprove = async () => {
        if (!selectedRequest) return;
        setProcessingId(selectedRequest._id);

        try {
            const res = await fetch('/api/requests/approve', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    requestId: selectedRequest._id,
                    department: formData.department,
                    assignee: formData.assignee,
                    priority: formData.priority
                }),
            });
            const data = await res.json();

            if (res.ok) {
                toast.success('Request approved & Ticket created!');
                setRequests(requests.filter(r => r._id !== selectedRequest._id));
                closeModal();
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
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">Approve Requests</h1>
                    <p className="text-sm sm:text-base text-gray-400">Review and approve pending ticket requests from users.</p>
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
                                                onClick={() => openApprovalModal(req)}
                                                disabled={processingId === req._id}
                                                className="flex-1 sm:flex-none flex items-center justify-center gap-2 rounded-xl bg-green-500/10 px-6 py-2.5 text-sm font-bold text-green-400 transition-all hover:bg-green-500/20 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed shadow-inner"
                                            >
                                                <FiCheck /> Approve Request
                                            </button>
                                        </div>
                                    </div>
                                </div>
                                <div className="absolute left-0 top-0 bottom-0 w-1 bg-blue-500/20" />
                            </motion.div>
                        ))
                    )}
                </div>

                {/* Approval Modal */}
                <AnimatePresence>
                    {isModalOpen && selectedRequest && (
                        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                onClick={closeModal}
                                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                            />
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                                className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-white/10 bg-zinc-900 shadow-2xl"
                            >
                                <div className="p-6">
                                    <div className="flex items-start justify-between">
                                        <div>
                                            <h2 className="text-xl font-bold text-white">Approve Ticket</h2>
                                            <p className="mt-1 text-sm text-gray-400">Configure ticket details before activating.</p>
                                        </div>
                                        <button onClick={closeModal} className="rounded-lg p-2 text-gray-400 hover:bg-white/5 hover:text-white">
                                            <FiX />
                                        </button>
                                    </div>

                                    <div className="mt-6 space-y-4">
                                        {/* Read-Only Info */}
                                        <div className="rounded-xl bg-white/5 p-4">
                                            <h3 className="text-sm font-medium text-white">{selectedRequest.subject}</h3>
                                            <p className="mt-1 text-sm text-gray-400 line-clamp-2">{selectedRequest.description}</p>
                                        </div>

                                        {/* Department Selection */}
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Department</label>
                                            <div className="relative">
                                                <select
                                                    value={formData.department}
                                                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                                                    className="w-full appearance-none rounded-xl border border-white/10 bg-zinc-800 px-4 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                >
                                                    {DEPARTMENTS.map(dept => (
                                                        <option key={dept} value={dept}>{dept}</option>
                                                    ))}
                                                </select>
                                                <FiChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                                            </div>
                                        </div>

                                        {/* Assignee Selection */}
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Assign To</label>
                                            <div className="relative">
                                                <select
                                                    value={formData.assignee}
                                                    onChange={(e) => setFormData({ ...formData, assignee: e.target.value })}
                                                    className="w-full appearance-none rounded-xl border border-white/10 bg-zinc-800 px-4 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                >
                                                    <option value="">-- Assign to Me --</option>
                                                    {users.map(u => (
                                                        <option key={u._id} value={u._id}>
                                                            {u.username} ({u.role})
                                                        </option>
                                                    ))}
                                                </select>
                                                <FiChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                                            </div>
                                        </div>

                                        {/* Priority Selection */}
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Priority</label>
                                            <div className="relative">
                                                <select
                                                    value={formData.priority}
                                                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                                                    className="w-full appearance-none rounded-xl border border-white/10 bg-zinc-800 px-4 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                >
                                                    {PRIORITIES.map(p => (
                                                        <option key={p} value={p}>{p}</option>
                                                    ))}
                                                </select>
                                                <FiChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mt-8 flex gap-3">
                                        <button
                                            onClick={closeModal}
                                            className="flex-1 rounded-xl border border-white/10 bg-transparent py-2.5 text-sm font-semibold text-white hover:bg-white/5 transition-colors"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            onClick={confirmApprove}
                                            disabled={processingId === selectedRequest._id}
                                            className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 transition-colors disabled:opacity-50"
                                        >
                                            {processingId === selectedRequest._id ? 'Creating...' : 'Confirm & Create'}
                                        </button>
                                    </div>
                                </div>
                            </motion.div>
                        </div>
                    )}
                </AnimatePresence>
            </div>
        </Layout>
    );
}
