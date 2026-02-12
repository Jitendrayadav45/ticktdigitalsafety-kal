import Layout from "@/components/Layout";
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from 'react-toastify';
import { TicketCardSkeleton } from "@/components/Skeleton";
import {
    FiPlus,
    FiSearch,
    FiFilter,
    FiChevronRight,
    FiClock,
    FiAlertCircle,
    FiCheckCircle,
    FiMoreHorizontal,
    FiUsers,
    FiX,
    FiHash,
    FiType,
    FiFlag,
    FiCalendar,
    FiUser
} from "react-icons/fi";

// --- API Fetch Logic ---

// --- BADGE HELPERS ---
const getStatusColor = (status) => {
    switch (status) {
        case "New": return "bg-yellow-500/10 text-yellow-400 border-yellow-500/20";
        case "In Progress": return "bg-blue-500/10 text-blue-400 border-blue-500/20";
        case "Review": return "bg-purple-500/10 text-purple-400 border-purple-500/20";
        case "Done": return "bg-green-500/10 text-green-400 border-green-500/20";
        case "Pending Approval": return "bg-orange-500/10 text-orange-400 border-orange-500/20";
        default: return "bg-gray-500/10 text-gray-400 border-gray-500/20";
    }
};

const getPriorityColor = (priority) => {
    switch (priority) {
        case "Critical": return "bg-red-500 text-white";
        case "High": return "bg-orange-500 text-white";
        case "Medium": return "bg-cyan-500 text-black";
        case "Low": return "bg-gray-500 text-white";
        default: return "bg-gray-500 text-white";
    }
};

export default function AllTickets() {
    const router = useRouter();
    const [user, setUser] = useState(null);
    const [isLoaded, setIsLoaded] = useState(false);

    // Filters
    const [searchText, setSearchText] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [deptFilter, setDeptFilter] = useState("All");
    const [filteredTickets, setFilteredTickets] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");
    const [tickets, setTickets] = useState([]); // Raw data from API
    const [updatingParams, setUpdatingParams] = useState({ id: null, status: null });
    const [showFilters, setShowFilters] = useState(false);

    // Pagination
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);


    // Modal State
    const [selectedTicket, setSelectedTicket] = useState(null);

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

    // --- Filtering Logic ---
    // --- Fetch Tickets ---
    useEffect(() => {
        const fetchTickets = async () => {
            setIsLoading(true);
            try {
                const res = await fetch(`/api/tickets/list?page=${page}&limit=10`);
                if (!res.ok) throw new Error('Failed to fetch tickets');
                const data = await res.json();

                // Map backend data to frontend format if needed
                const formatted = data.data.map(t => ({
                    id: t._id,
                    title: t.subject,
                    desc: t.description || "No description available",
                    status: t.status === 'in_progress' ? 'In Progress' : t.status.charAt(0).toUpperCase() + t.status.slice(1),
                    priority: t.priority,
                    dept: t.department,
                    assignee: t.assignee ? t.assignee.username : 'Unassigned',
                    date: new Date(t.createdAt).toLocaleDateString(),
                }));

                setTickets(formatted);
                setFilteredTickets(formatted);

                if (data.pagination) {
                    setTotalPages(data.pagination.totalPages);
                }
            } catch (err) {
                console.error(err);
                setError("Could not load tickets");
            } finally {
                setIsLoading(false);
            }
        };

        if (isLoaded) {
            fetchTickets();
        }
    }, [isLoaded, page]);

    // --- Filtering Logic ---
    useEffect(() => {
        let result = tickets;

        if (searchText) {
            const lowerSearch = searchText.toLowerCase();
            result = result.filter(
                (t) =>
                    t.id.toLowerCase().includes(lowerSearch) ||
                    t.title.toLowerCase().includes(lowerSearch) ||
                    t.desc.toLowerCase().includes(lowerSearch)
            );
        }

        if (statusFilter !== "All") {
            result = result.filter((t) => t.status === statusFilter);
        }

        if (deptFilter !== "All") {
            result = result.filter((t) => t.dept === deptFilter);
        }

        setFilteredTickets(result);
    }, [searchText, statusFilter, deptFilter]);

    // --- Close Modal on Esc ---
    useEffect(() => {
        const handleEsc = (e) => {
            if (e.key === 'Escape') setSelectedTicket(null);
        };
        window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, []);

    const handleUpdateStatus = async (ticketId, newStatus) => {
        setUpdatingParams({ id: ticketId, status: newStatus });
        try {
            const res = await fetch('/api/tickets/update', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ticketId, status: newStatus.toLowerCase() === 'in progress' ? 'in_progress' : newStatus.toLowerCase() }),
            });

            if (res.ok) {
                // Update local state
                setTickets(tickets.map(t =>
                    t.id === ticketId ? { ...t, status: newStatus } : t
                ));
                // Also update filtered tickets logic implicitly by re-rendering or manual update
                setFilteredTickets(prev => prev.map(t =>
                    t.id === ticketId ? { ...t, status: newStatus } : t
                ));

                // If selected ticket is the one being updated
                if (selectedTicket && selectedTicket.id === ticketId) {
                    setSelectedTicket(prev => ({ ...prev, status: newStatus }));
                }
                toast.success(`Ticket status updated to ${newStatus}`);
            } else {
                toast.error("Failed to update ticket status");
            }
        } catch (error) {
            console.error("Failed to update status", error);
            toast.error("Network error during update");
        } finally {
            setUpdatingParams({ id: null, status: null });
        }
    };

    const handleNewTicket = () => {
        router.push("/newticket");
    };

    if (!isLoaded) return null;

    return (
        <Layout title="All Tickets | Ticketing System">
            <div className="space-y-8">

                {/* 1. Header */}
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                    <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                    >
                        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">All Tickets</h1>
                        <p className="text-sm sm:text-base text-gray-400">Manage and track all support requests</p>
                    </motion.div>

                    <motion.button
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        onClick={handleNewTicket}
                        className="group flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white transition-all hover:bg-blue-500 active:scale-95"
                    >
                        <FiPlus className="text-lg transition-transform group-hover:rotate-90" />
                        New Ticket
                    </motion.button>
                </div>

                {/* 2. Filter Bar - Now Collapsible on Mobile */}
                <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between md:hidden">
                        <button
                            onClick={() => setShowFilters(!showFilters)}
                            className="flex items-center gap-2 rounded-xl border border-white/10 bg-zinc-900/50 px-4 py-2.5 text-sm font-semibold text-white transition-all active:scale-95"
                        >
                            <FiFilter className={showFilters ? "text-blue-400" : "text-gray-400"} />
                            {showFilters ? "Hide Filters" : "Show Filters"}
                        </button>
                        <div className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
                            {filteredTickets.length} Tickets
                        </div>
                    </div>

                    <AnimatePresence>
                        {(showFilters || (typeof window !== "undefined" && window.innerWidth >= 768)) && (
                            <motion.div
                                initial={{ opacity: 0, height: 0, marginTop: 0 }}
                                animate={{ opacity: 1, height: "auto", marginTop: 0 }}
                                exit={{ opacity: 0, height: 0, marginTop: 0 }}
                                className="overflow-hidden md:!h-auto md:!opacity-100 md:!mt-0"
                            >
                                <div className="flex flex-col gap-4 rounded-2xl border border-white/5 bg-zinc-900/50 p-4 backdrop-blur-md md:flex-row">
                                    {/* Search */}
                                    <div className="relative flex-1">
                                        <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                                        <input
                                            type="text"
                                            placeholder="Search by ID or Subject..."
                                            value={searchText}
                                            onChange={(e) => setSearchText(e.target.value)}
                                            className="w-full rounded-xl border border-white/10 bg-black/20 px-10 py-2.5 text-sm text-white placeholder-gray-500 outline-none transition-colors focus:border-blue-500/50 focus:bg-black/40"
                                        />
                                    </div>

                                    {/* Status Filter */}
                                    <div className="relative min-w-[160px]">
                                        <FiFilter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                                        <select
                                            value={statusFilter}
                                            onChange={(e) => setStatusFilter(e.target.value)}
                                            className="w-full appearance-none rounded-xl border border-white/10 bg-black/20 px-10 py-2.5 text-sm text-white outline-none transition-colors focus:border-blue-500/50 focus:bg-black/40"
                                        >
                                            <option value="All">All Status</option>
                                            <option value="New">New</option>
                                            <option value="In Progress">In Progress</option>
                                            <option value="Review">Review</option>
                                            <option value="Done">Done</option>
                                        </select>
                                    </div>

                                    {/* Dept Filter */}
                                    <div className="relative min-w-[160px]">
                                        <FiUsers className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                                        <select
                                            value={deptFilter}
                                            onChange={(e) => setDeptFilter(e.target.value)}
                                            className="w-full appearance-none rounded-xl border border-white/10 bg-black/20 px-10 py-2.5 text-sm text-white outline-none transition-colors focus:border-blue-500/50 focus:bg-black/40"
                                        >
                                            <option value="All">All Depts</option>
                                            <option value="IT">IT</option>
                                            <option value="Ops">Operations</option>
                                            <option value="Social">Social Media</option>
                                            <option value="HR">HR</option>
                                        </select>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* 3. Tickets List */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.2 }}
                    className="space-y-4"
                >
                    {isLoading ? (
                        <div className="grid gap-4">
                            {[...Array(5)].map((_, i) => <TicketCardSkeleton key={i} />)}
                        </div>
                    ) : filteredTickets.length > 0 ? (
                        <div className="grid gap-4">
                            {filteredTickets.map((ticket, idx) => (
                                <motion.div
                                    key={ticket.id}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: idx * 0.05 }}
                                    onClick={() => setSelectedTicket(ticket)}
                                    className="group relative overflow-hidden rounded-2xl border border-white/5 bg-zinc-900/30 p-5 shadow-lg backdrop-blur-md transition-all hover:border-white/10 hover:bg-zinc-900/50 active:scale-[0.98] cursor-pointer"
                                >
                                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                        {/* Left Side: Info */}
                                        <div className="flex flex-1 items-start gap-4">
                                            <div className="hidden sm:flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/5 font-bold text-gray-400 border border-white/5 group-hover:border-blue-500/30 group-hover:bg-blue-500/5 transition-all">
                                                {ticket.dept.substring(0, 2)}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center justify-between sm:justify-start gap-3">
                                                    <span className="font-mono text-[10px] text-gray-500 uppercase tracking-widest">#{ticket.id.slice(-6)}</span>
                                                    <div className="flex sm:hidden items-center gap-2">
                                                        <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${getPriorityColor(ticket.priority)} bg-opacity-20`}>
                                                            {ticket.priority}
                                                        </span>
                                                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${getStatusColor(ticket.status)}`}>
                                                            {ticket.status}
                                                        </span>
                                                    </div>
                                                </div>
                                                <h3 className="mt-1 text-base font-bold text-white group-hover:text-blue-400 transition-colors truncate">
                                                    {ticket.title}
                                                </h3>
                                                <p className="mt-1 line-clamp-1 text-sm text-gray-400 font-medium">
                                                    {ticket.desc}
                                                </p>
                                                <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-gray-500">
                                                    <span className="flex items-center gap-1.5 bg-white/5 px-2 py-1 rounded-lg">
                                                        <FiClock className="text-gray-600" /> {ticket.date}
                                                    </span>
                                                    <span className="flex items-center gap-1.5 bg-white/5 px-2 py-1 rounded-lg">
                                                        <FiUser className="text-gray-600" /> {ticket.assignee}
                                                    </span>
                                                    <span className="sm:hidden flex items-center gap-1.5 bg-white/5 px-2 py-1 rounded-lg uppercase font-bold text-[10px] tracking-tighter">
                                                        {ticket.dept}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Right Side: Desktop Badges & Action */}
                                        <div className="hidden sm:flex shrink-0 flex-col items-end gap-3">
                                            <div className="flex items-center gap-2">
                                                <span className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${getPriorityColor(ticket.priority)} bg-opacity-20`}>
                                                    {ticket.priority}
                                                </span>
                                                <span className={`rounded-full border px-3 py-1 text-[10px] font-bold ${getStatusColor(ticket.status)}`}>
                                                    {ticket.status}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity">
                                                View Details <FiChevronRight />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Subtle Gradient Hover Effect */}
                                    <div className="absolute inset-0 bg-gradient-to-r from-blue-500/0 via-blue-500/0 to-blue-500/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                                </motion.div>
                            ))}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-20 text-center text-gray-500">
                            <div className="mb-4 rounded-full bg-white/5 p-4">
                                <FiSearch className="h-8 w-8 text-gray-600" />
                            </div>
                            <h3 className="text-lg font-medium text-white">No tickets found</h3>
                            <p className="mt-1 text-sm">Try adjusting your search or filters</p>
                        </div>
                    )}
                </motion.div>

                {/* --- TICKET DETAIL MODAL --- */}
                <AnimatePresence>
                    {selectedTicket && (
                        <>
                            {/* Backdrop with Blur */}
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                onClick={() => setSelectedTicket(null)}
                                className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
                            >
                                {/* Modal Content */}
                                <motion.div
                                    initial={{ scale: 0.95, opacity: 0, y: 20 }}
                                    animate={{ scale: 1, opacity: 1, y: 0 }}
                                    exit={{ scale: 0.95, opacity: 0, y: 20 }}
                                    onClick={(e) => e.stopPropagation()} // Prevent closing when clicking inside modal
                                    className="w-full max-w-2xl max-h-[90vh] overflow-hidden rounded-2xl border border-white/10 bg-zinc-900 shadow-2xl relative flex flex-col"
                                >
                                    {/* Close Button */}
                                    <button
                                        onClick={() => setSelectedTicket(null)}
                                        className="absolute right-4 top-4 z-10 rounded-full p-2 text-gray-400 hover:bg-white/10 hover:text-white transition-colors"
                                    >
                                        <FiX size={20} />
                                    </button>

                                    {/* Modal Header */}
                                    <div className="border-b border-white/5 bg-white/5 p-6 sm:p-8 shrink-0">
                                        <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-4">
                                            <span className="font-mono text-[10px] sm:text-sm text-gray-500 flex items-center gap-1">
                                                <FiHash className="text-gray-600" /> {selectedTicket.id.slice(-6)}
                                            </span>
                                            <span className={`rounded-full border px-2 py-0.5 text-[10px] sm:text-xs font-medium ${getStatusColor(selectedTicket.status)}`}>
                                                {selectedTicket.status}
                                            </span>
                                            <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${getPriorityColor(selectedTicket.priority)} bg-opacity-20`}>
                                                {selectedTicket.priority}
                                            </span>
                                        </div>
                                        <h2 className="text-xl sm:text-2xl font-bold text-white leading-tight">
                                            {selectedTicket.title}
                                        </h2>
                                    </div>

                                    {/* Modal Body */}
                                    <div className="p-6 sm:p-8 space-y-6 overflow-y-auto custom-scrollbar flex-1">

                                        {/* Description */}
                                        <div className="space-y-2">
                                            <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wider">Description</h3>
                                            <p className="text-gray-300 leading-relaxed text-sm sm:text-base whitespace-pre-wrap">
                                                {selectedTicket.desc}
                                            </p>
                                        </div>

                                        {/* Meta Grid */}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 pt-4 border-t border-white/5">

                                            <div className="space-y-1">
                                                <h4 className="flex items-center gap-2 text-xs font-medium text-gray-500">
                                                    <FiUsers /> Department
                                                </h4>
                                                <p className="text-sm sm:text-base text-white font-medium">{selectedTicket.dept}</p>
                                            </div>

                                            <div className="space-y-1">
                                                <h4 className="flex items-center gap-2 text-xs font-medium text-gray-500">
                                                    <FiUser /> Assignee
                                                </h4>
                                                <p className="text-sm sm:text-base text-white font-medium">{selectedTicket.assignee}</p>
                                            </div>

                                            <div className="space-y-1">
                                                <h4 className="flex items-center gap-2 text-xs font-medium text-gray-500">
                                                    <FiCalendar /> Date Created
                                                </h4>
                                                <p className="text-sm sm:text-base text-white font-medium">{selectedTicket.date}</p>
                                            </div>

                                            <div className="space-y-1">
                                                <h4 className="flex items-center gap-2 text-xs font-medium text-gray-500">
                                                    <FiType /> Ticket Type
                                                </h4>
                                                <p className="text-sm sm:text-base text-white font-medium">Incident</p>
                                            </div>

                                        </div>
                                    </div>

                                    {/* Modal Footer */}
                                    <div className="border-t border-white/5 bg-black/40 p-4 sm:px-8 shrink-0">
                                        <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
                                            <div className="flex gap-2">
                                                {selectedTicket.status !== 'Done' && (
                                                    <button
                                                        onClick={() => handleUpdateStatus(selectedTicket.id, 'Done')}
                                                        disabled={updatingParams.id === selectedTicket.id}
                                                        className="flex-1 sm:flex-none flex items-center justify-center gap-2 rounded-xl bg-green-500/10 px-4 py-2.5 text-sm font-medium text-green-400 hover:bg-green-500/20 transition-colors disabled:opacity-50"
                                                    >
                                                        <FiCheckCircle /> Mark as Done
                                                    </button>
                                                )}
                                                {selectedTicket.status !== 'In Progress' && selectedTicket.status !== 'Done' && (
                                                    <button
                                                        onClick={() => handleUpdateStatus(selectedTicket.id, 'In Progress')}
                                                        disabled={updatingParams.id === selectedTicket.id}
                                                        className="flex-1 sm:flex-none flex items-center justify-center gap-2 rounded-xl bg-blue-500/10 px-4 py-2.5 text-sm font-medium text-blue-400 hover:bg-blue-500/20 transition-colors disabled:opacity-50"
                                                    >
                                                        Start Working
                                                    </button>
                                                )}
                                            </div>

                                            <button
                                                onClick={() => setSelectedTicket(null)}
                                                className="rounded-xl border border-white/10 bg-white/5 px-6 py-2.5 text-sm font-medium text-white hover:bg-white/10 transition-colors sm:w-auto w-full"
                                            >
                                                Close
                                            </button>
                                        </div>
                                    </div>

                                </motion.div>
                            </motion.div>
                        </>
                    )}
                </AnimatePresence>

            </div>
        </Layout>
    );
}
