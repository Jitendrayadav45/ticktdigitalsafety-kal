import Layout from "@/components/Layout";
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { motion, AnimatePresence } from "framer-motion";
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
            }
        } catch (error) {
            console.error("Failed to update status", error);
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
                        <h1 className="text-3xl font-bold tracking-tight">All Tickets</h1>
                        <p className="text-gray-400">Manage and track all support requests</p>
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

                {/* 2. Filter Bar */}
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="flex flex-col gap-4 rounded-2xl border border-white/5 bg-zinc-900/50 p-4 backdrop-blur-md md:flex-row"
                >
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
                </motion.div>

                {/* 3. Tickets List */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.2 }}
                    className="rounded-2xl border border-white/5 bg-zinc-900/30 backdrop-blur-md overflow-hidden"
                >
                    {filteredTickets.length > 0 ? (
                        <div className="divide-y divide-white/5">
                            {filteredTickets.map((ticket, idx) => (
                                <motion.div
                                    key={ticket.id}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: idx * 0.05 }}
                                    onClick={() => setSelectedTicket(ticket)}
                                    className="group flex cursor-pointer flex-col gap-4 p-5 transition-all hover:bg-white/5 sm:flex-row sm:items-center sm:justify-between"
                                >
                                    {/* Left Side: Info */}
                                    <div className="flex flex-1 items-start gap-4">
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-sm font-bold text-gray-400">
                                            {ticket.dept.substring(0, 2)}
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-3">
                                                <span className="font-mono text-xs text-gray-500">{ticket.id}</span>
                                                <h3 className="font-semibold text-white group-hover:text-blue-400 transition-colors">
                                                    {ticket.title}
                                                </h3>
                                            </div>
                                            <p className="mt-1 line-clamp-1 text-sm text-gray-400">
                                                {ticket.desc}
                                            </p>
                                            <div className="mt-3 flex items-center gap-2 text-xs text-gray-500 sm:hidden">
                                                <FiClock /> {ticket.date}
                                                <span>•</span>
                                                {ticket.assignee}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Right Side: Meta & Actions */}
                                    <div className="flex shrink-0 items-center justify-between gap-4 sm:justify-end">

                                        {/* Badges */}
                                        <div className="flex items-center gap-2">
                                            <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${getPriorityColor(ticket.priority)} bg-opacity-20`}>
                                                {ticket.priority}
                                            </span>
                                            <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${getStatusColor(ticket.status)}`}>
                                                {ticket.status}
                                            </span>
                                        </div>

                                        {/* Desktop Meta */}
                                        <div className="hidden flex-col items-end gap-1 text-right text-xs text-gray-500 sm:flex">
                                            <div className="flex items-center gap-1">
                                                <FiClock className="h-3 w-3" />
                                                {ticket.date}
                                            </div>
                                            <div>{ticket.assignee}</div>
                                        </div>

                                        {/* Action Icon */}

                                    </div>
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
                                className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
                            >
                                {/* Modal Content */}
                                <motion.div
                                    initial={{ scale: 0.95, opacity: 0, y: 20 }}
                                    animate={{ scale: 1, opacity: 1, y: 0 }}
                                    exit={{ scale: 0.95, opacity: 0, y: 20 }}
                                    onClick={(e) => e.stopPropagation()} // Prevent closing when clicking inside modal
                                    className="w-full max-w-2xl overflow-hidden rounded-2xl border border-white/10 bg-zinc-900 shadow-2xl relative"
                                >
                                    {/* Close Button */}
                                    <button
                                        onClick={() => setSelectedTicket(null)}
                                        className="absolute right-4 top-4 rounded-full p-2 text-gray-400 hover:bg-white/10 hover:text-white transition-colors"
                                    >
                                        <FiX size={20} />
                                    </button>

                                    {/* Modal Header */}
                                    <div className="border-b border-white/5 bg-white/5 p-6 md:p-8">
                                        <div className="flex items-center gap-3 mb-4">
                                            <span className="font-mono text-sm text-gray-500 flex items-center gap-1">
                                                <FiHash className="text-gray-600" /> {selectedTicket.id}
                                            </span>
                                            <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${getStatusColor(selectedTicket.status)}`}>
                                                {selectedTicket.status}
                                            </span>
                                            <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${getPriorityColor(selectedTicket.priority)} bg-opacity-20`}>
                                                {selectedTicket.priority}
                                            </span>
                                        </div>
                                        <h2 className="text-2xl font-bold text-white leading-tight">
                                            {selectedTicket.title}
                                        </h2>
                                    </div>

                                    {/* Modal Body */}
                                    <div className="p-6 md:p-8 space-y-6">

                                        {/* Description */}
                                        <div className="space-y-2">
                                            <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider">Description</h3>
                                            <p className="text-gray-300 leading-relaxed text-sm md:text-base">
                                                {selectedTicket.desc}
                                            </p>
                                        </div>

                                        {/* Meta Grid */}
                                        <div className="grid grid-cols-2 gap-6 pt-4 border-t border-white/5">

                                            <div className="space-y-1">
                                                <h4 className="flex items-center gap-2 text-xs font-medium text-gray-500">
                                                    <FiUsers /> Department
                                                </h4>
                                                <p className="text-white font-medium">{selectedTicket.dept}</p>
                                            </div>

                                            <div className="space-y-1">
                                                <h4 className="flex items-center gap-2 text-xs font-medium text-gray-500">
                                                    <FiUser /> Assignee
                                                </h4>
                                                <p className="text-white font-medium">{selectedTicket.assignee}</p>
                                            </div>

                                            <div className="space-y-1">
                                                <h4 className="flex items-center gap-2 text-xs font-medium text-gray-500">
                                                    <FiCalendar /> Date Created
                                                </h4>
                                                <p className="text-white font-medium">{selectedTicket.date}</p>
                                            </div>

                                            <div className="space-y-1">
                                                <h4 className="flex items-center gap-2 text-xs font-medium text-gray-500">
                                                    <FiType /> Ticket Type
                                                </h4>
                                                <p className="text-white font-medium">Incident</p> {/* Mocked for now */}
                                            </div>

                                        </div>
                                    </div>

                                    {/* Modal Footer */}
                                    <div className="border-t border-white/5 bg-black/20 p-4 md:px-8 flex justify-between items-center">
                                        <div className="flex gap-2">
                                            {selectedTicket.status !== 'Done' && (
                                                <button
                                                    onClick={() => handleUpdateStatus(selectedTicket.id, 'Done')}
                                                    disabled={updatingParams.id === selectedTicket.id}
                                                    className="flex items-center gap-2 rounded-xl bg-green-500/10 px-4 py-2 text-sm font-medium text-green-400 hover:bg-green-500/20 transition-colors disabled:opacity-50"
                                                >
                                                    <FiCheckCircle /> Mark as Done
                                                </button>
                                            )}
                                            {selectedTicket.status !== 'In Progress' && selectedTicket.status !== 'Done' && (
                                                <button
                                                    onClick={() => handleUpdateStatus(selectedTicket.id, 'In Progress')}
                                                    disabled={updatingParams.id === selectedTicket.id}
                                                    className="flex items-center gap-2 rounded-xl bg-blue-500/10 px-4 py-2 text-sm font-medium text-blue-400 hover:bg-blue-500/20 transition-colors disabled:opacity-50"
                                                >
                                                    Start Working
                                                </button>
                                            )}
                                        </div>

                                        <button
                                            onClick={() => setSelectedTicket(null)}
                                            className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-white hover:bg-white/10 transition-colors"
                                        >
                                            Close
                                        </button>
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
