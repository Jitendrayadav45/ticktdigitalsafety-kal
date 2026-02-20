import Layout from "@/components/Layout";
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { motion } from "framer-motion";
import useSWR, { mutate } from 'swr';
import { AnimatePresence } from "framer-motion";
import { toast } from 'react-toastify';
import { KPICardSkeleton, ChartSkeleton, TableSkeleton, TeamSkeleton } from "@/components/Skeleton";
import {
    FiFileText,
    FiClock,
    FiCheckCircle,
    FiAlertTriangle,
    FiUsers,
    FiActivity,
    FiArrowUp,
    FiX,
    FiHash,
    FiCalendar,
    FiUser,
    FiLoader
} from "react-icons/fi";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Cell,
} from "recharts";

const fetcher = (...args) => fetch(...args).then(res => res.json());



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


export default function Dashboard() {
    const router = useRouter();
    const [user, setUser] = useState(null);
    const [isLoaded, setIsLoaded] = useState(false);

    // --- Auth Check ---
    const [stats, setStats] = useState({
        total: 0,
        pending: 0,
        completed: 0,
        inProgress: 0,
        breaches: 0,
        avgResolutionTime: 0,
        breachRate: 0
    });
    const [chartData, setChartData] = useState([]);
    const [recentTickets, setRecentTickets] = useState([]);
    const [activeTeam, setActiveTeam] = useState([]);

    // Modal State
    const [selectedTicket, setSelectedTicket] = useState(null);
    const [updatingParams, setUpdatingParams] = useState({ id: null, status: null });

    // --- Auth Check ---
    useEffect(() => {
        const checkSession = async () => {
            try {
                const storedSession = localStorage.getItem("ticketing_session");
                if (!storedSession) {
                    router.replace("/");
                } else {
                    const sessionUser = JSON.parse(storedSession).user;
                    setUser(sessionUser);
                    setIsLoaded(true);

                    // --- Heartbeat: Mark user as active ---
                    try {
                        await fetch('/api/users/ping', { method: 'POST' });
                    } catch (err) {
                        // Silent fail for heartbeat
                        console.error("Heartbeat failed", err);
                    }
                }
            } catch (e) {
                router.replace("/");
            }
        };
        checkSession();
    }, [router]);

    // --- SWR Data Fetching ---
    const { data: ticketData, error: ticketError } = useSWR(isLoaded ? '/api/tickets/list' : null, fetcher, { refreshInterval: 5000 });
    const { data: userData, error: userError } = useSWR(isLoaded ? '/api/users/list' : null, fetcher, { refreshInterval: 10000 });

    useEffect(() => {
        if (!ticketData || !userData) return;

        const tickets = ticketData.data || [];
        const users = userData.data || [];

        // --- Calculate Stats ---
        const total = tickets.length;
        // Count both 'new' tickets and 'Pending Approval' requests as pending
        const pending = tickets.filter(t => t.status === 'new' || t.status === 'Pending Approval').length;
        const inProgress = tickets.filter(t => t.status === 'in_progress').length;
        const completed = tickets.filter(t => t.status === 'done').length;

        // SLA Breaches & Rate
        const now = new Date();
        const breaches = tickets.filter(t => {
            if (t.status === 'done' && t.resolvedAt) {
                return new Date(t.resolvedAt) > new Date(t.slaDueAt);
            }
            if (t.status !== 'done' && t.slaDueAt) {
                return now > new Date(t.slaDueAt);
            }
            return false;
        }).length;

        const breachRate = total > 0 ? Math.round((breaches / total) * 100) : 0;

        // Avg Resolution Time
        const resolvedTickets = tickets.filter(t => t.status === 'done' && t.resolvedAt);
        let avgResolutionTime = 0;
        if (resolvedTickets.length > 0) {
            const totalTimeMs = resolvedTickets.reduce((acc, t) => {
                const start = new Date(t.createdAt);
                const end = new Date(t.resolvedAt);
                return acc + (end - start);
            }, 0);
            avgResolutionTime = Math.round(totalTimeMs / (resolvedTickets.length * 1000 * 60 * 60)); // Hours
        }

        setStats({
            total,
            pending,
            inProgress,
            completed,
            breaches,
            avgResolutionTime,
            breachRate
        });

        // --- Chart Data ---
        const deptCounts = {};
        tickets.forEach(t => {
            deptCounts[t.department] = (deptCounts[t.department] || 0) + 1;
        });
        const chart = Object.keys(deptCounts).map(dept => ({
            name: dept,
            tickets: deptCounts[dept]
        }));
        setChartData(chart);

        // --- Recent Activity ---
        setRecentTickets(tickets.slice(0, 5));

        // --- Active Team ---
        const twoMinsAgo = new Date(now.getTime() - 2 * 60 * 1000);
        const formattedUsers = users.map(u => ({
            name: u.username,
            role: u.role,
            online: u.lastActiveAt ? new Date(u.lastActiveAt) > twoMinsAgo : false
        })).sort((a, b) => (a.online === b.online ? 0 : a.online ? -1 : 1)); // Show online first


        setActiveTeam(formattedUsers);

    }, [ticketData, userData]);

    const handleUpdateStatus = async (ticketId, newStatus) => {
        setUpdatingParams({ id: ticketId, status: newStatus });
        try {
            const res = await fetch('/api/tickets/update', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ticketId, status: newStatus.toLowerCase() === 'in progress' ? 'in_progress' : newStatus.toLowerCase() }),
            });

            if (res.ok) {
                // Refresh data via SWR
                mutate('/api/tickets/list');
                toast.success(`Ticket status updated to ${newStatus}`);

                // Update local selected ticket if open
                if (selectedTicket && selectedTicket._id === ticketId) {
                    setSelectedTicket(prev => ({ ...prev, status: newStatus }));
                }
            } else {
                toast.error("Failed to update status");
            }
        } catch (error) {
            console.error(error);
            toast.error("Network error during update");
        } finally {
            setUpdatingParams({ id: null, status: null });
        }
    };

    const isLoading = !ticketData || !userData;

    if (!isLoaded) return null;

    return (
        <Layout title="Dashboard | Ticketing System">
            <div className="space-y-8">

                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center justify-between"
                >
                    <div className="flex flex-col gap-1">
                        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Operations Overview</h1>
                        <p className="text-sm sm:text-base text-gray-400">Welcome back, {user?.username}.</p>
                    </div>
                    <img
                        src="/logo.png"
                        alt="Logo"
                        className="h-12 w-auto object-contain opacity-80"
                    />
                </motion.div>

                {/* 2. KPI Cards */}
                <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
                    {isLoading ? (
                        <>
                            {[...Array(4)].map((_, i) => <KPICardSkeleton key={i} />)}
                        </>
                    ) : (
                        <>
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="group relative overflow-hidden rounded-2xl border border-white/5 bg-zinc-900/50 p-4 sm:p-6 backdrop-blur-md transition-all hover:border-white/10 hover:bg-zinc-900/80 shadow-lg"
                            >
                                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                                    <div>
                                        <p className="text-[10px] sm:text-sm font-medium text-gray-400 uppercase tracking-wider">Total Tickets</p>
                                        <h3 className="mt-1 text-2xl sm:text-3xl font-bold text-white leading-none">{stats.total}</h3>
                                    </div>
                                    <div className="rounded-xl p-2 sm:p-3 bg-blue-500 bg-opacity-10 self-start">
                                        <FiFileText className="h-5 w-5 sm:h-6 sm:w-6 text-blue-400" />
                                    </div>
                                </div>
                            </motion.div>

                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.1 }}
                                className="group relative overflow-hidden rounded-2xl border border-white/5 bg-zinc-900/50 p-4 sm:p-6 backdrop-blur-md transition-all hover:border-white/10 hover:bg-zinc-900/80 shadow-lg"
                            >
                                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                                    <div>
                                        <p className="text-[10px] sm:text-sm font-medium text-gray-400 uppercase tracking-wider">Pending</p>
                                        <h3 className="mt-1 text-2xl sm:text-3xl font-bold text-white leading-none">{stats.pending}</h3>
                                    </div>
                                    <div className="rounded-xl p-2 sm:p-3 bg-yellow-500 bg-opacity-10 self-start">
                                        <FiClock className="h-5 w-5 sm:h-6 sm:w-6 text-yellow-400" />
                                    </div>
                                </div>
                            </motion.div>



                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.2 }}
                                className="group relative overflow-hidden rounded-2xl border border-white/5 bg-zinc-900/50 p-4 sm:p-6 backdrop-blur-md transition-all hover:border-white/10 hover:bg-zinc-900/80 shadow-lg"
                            >
                                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                                    <div>
                                        <p className="text-[10px] sm:text-sm font-medium text-gray-400 uppercase tracking-wider">In Progress</p>
                                        <h3 className="mt-1 text-2xl sm:text-3xl font-bold text-white leading-none">{stats.inProgress}</h3>
                                    </div>
                                    <div className="rounded-xl p-2 sm:p-3 bg-purple-500 bg-opacity-10 self-start">
                                        <FiLoader className="h-5 w-5 sm:h-6 sm:w-6 text-purple-400 animate-spin-slow" />
                                    </div>
                                </div>
                            </motion.div>

                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.3 }}
                                className="group relative overflow-hidden rounded-2xl border border-white/5 bg-zinc-900/50 p-4 sm:p-6 backdrop-blur-md transition-all hover:border-white/10 hover:bg-zinc-900/80 shadow-lg"
                            >
                                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                                    <div>
                                        <p className="text-[10px] sm:text-sm font-medium text-gray-400 uppercase tracking-wider">Completed</p>
                                        <h3 className="mt-1 text-2xl sm:text-3xl font-bold text-white leading-none">{stats.completed}</h3>
                                    </div>
                                    <div className="rounded-xl p-2 sm:p-3 bg-green-500 bg-opacity-10 self-start">
                                        <FiCheckCircle className="h-5 w-5 sm:h-6 sm:w-6 text-green-400" />
                                    </div>
                                </div>
                            </motion.div>
                        </>
                    )}
                </div>

                {/* 2.5. Performance Metrics (Row 2) */}
                <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.4 }}
                        className="group relative overflow-hidden rounded-2xl border border-white/5 bg-zinc-900/50 p-4 sm:p-6 backdrop-blur-md transition-all hover:border-white/10 hover:bg-zinc-900/80 shadow-lg"
                    >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                            <div>
                                <p className="text-[10px] sm:text-sm font-medium text-gray-400 uppercase tracking-wider">Resolution</p>
                                <h3 className="mt-1 text-2xl sm:text-3xl font-bold text-white leading-none">{stats.avgResolutionTime}h</h3>
                            </div>
                            <div className="rounded-xl p-2 sm:p-3 bg-indigo-500 bg-opacity-10 self-start">
                                <FiActivity className="h-5 w-5 sm:h-6 sm:w-6 text-indigo-400" />
                            </div>
                        </div>
                    </motion.div>
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.4 }}
                        className="group relative overflow-hidden rounded-2xl border border-white/5 bg-zinc-900/50 p-4 sm:p-6 backdrop-blur-md transition-all hover:border-white/10 hover:bg-zinc-900/80 shadow-lg"
                    >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                            <div>
                                <p className="text-[10px] sm:text-sm font-medium text-gray-400 uppercase tracking-wider">SLA Breach</p>
                                <h3 className="mt-1 text-2xl sm:text-3xl font-bold text-white leading-none">{stats.breachRate}%</h3>
                            </div>
                            <div className="rounded-xl p-2 sm:p-3 bg-red-500 bg-opacity-10 self-start">
                                <FiAlertTriangle className="h-5 w-5 sm:h-6 sm:w-6 text-red-400" />
                            </div>
                        </div>
                        <div className="mt-3 text-[10px] sm:text-xs text-gray-500 flex items-center gap-1.5 font-medium">
                            <span className="h-1.5 w-1.5 rounded-full bg-red-500/50"></span>
                            {stats.breaches} total breaches
                        </div>
                    </motion.div>
                </div>

                {/* 3. Charts & Activity Grid */}
                <div className="grid gap-6 lg:grid-cols-3">
                    {isLoading ? (
                        <>
                            <div className="lg:col-span-2">
                                <ChartSkeleton />
                            </div>
                            <TeamSkeleton />
                        </>
                    ) : (
                        <>
                            {/* Ticket Volume Chart */}
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: 0.2 }}
                                className="rounded-2xl border border-white/5 bg-zinc-900/50 p-5 sm:p-6 backdrop-blur-md lg:col-span-2 shadow-xl"
                            >
                                <div className="mb-6 flex items-center justify-between">
                                    <h3 className="text-base sm:text-lg font-semibold text-white">Ticket Volume</h3>
                                    <div className="flex gap-2">
                                        <span className="h-3 w-3 rounded-full bg-blue-500"></span>
                                        <span className="text-[10px] sm:text-xs text-gray-400">Tickets</span>
                                    </div>
                                </div>
                                <div className="h-64 w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={chartData}>
                                            <CartesianGrid strokeDasharray="3 3" opacity={0.1} vertical={false} />
                                            <XAxis
                                                dataKey="name"
                                                stroke="#525252"
                                                tick={{ fill: "#a3a3a3", fontSize: 10 }}
                                                axisLine={false}
                                                tickLine={false}
                                            />
                                            <YAxis
                                                stroke="#525252"
                                                tick={{ fill: "#a3a3a3", fontSize: 10 }}
                                                axisLine={false}
                                                tickLine={false}
                                            />
                                            <Tooltip
                                                contentStyle={{
                                                    backgroundColor: "#18181b",
                                                    border: "1px solid #27272a",
                                                    borderRadius: "12px",
                                                    fontSize: "12px"
                                                }}
                                                itemStyle={{ color: "#fff" }}
                                                cursor={{ fill: "transparent" }}
                                            />
                                            <Bar dataKey="tickets" radius={[6, 6, 0, 0]}>
                                                {chartData.map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={index % 2 === 0 ? "#3b82f6" : "#60a5fa"} />
                                                ))}
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </motion.div>

                            {/* Active Team */}
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: 0.3 }}
                                className="flex flex-col rounded-2xl border border-white/5 bg-zinc-900/50 p-5 sm:p-6 backdrop-blur-md shadow-xl max-h-[400px] lg:max-h-none"
                            >
                                <div className="mb-6 flex items-center justify-between">
                                    <h3 className="text-base sm:text-lg font-semibold text-white">Active Team</h3>
                                    <span className="rounded-full bg-blue-500/10 px-2.5 py-1 text-[10px] font-bold text-blue-400 border border-blue-500/20 uppercase">
                                        Live
                                    </span>
                                </div>
                                <div className="flex-1 space-y-3 overflow-y-auto pr-2 custom-scrollbar">
                                    {activeTeam.map((member, idx) => (
                                        <div
                                            key={idx}
                                            className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/5 p-3 transition-all hover:bg-white/10 hover:translate-x-1"
                                        >
                                            <div className="relative shrink-0">
                                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-800 font-bold text-gray-400 border border-white/5 shadow-inner">
                                                    {member.name.charAt(0).toUpperCase()}
                                                </div>
                                                <span
                                                    className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-zinc-900 ${member.online ? "bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]" : "bg-zinc-600"
                                                        }`}
                                                />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-semibold text-white" title={member.name}>
                                                    {member.name}
                                                </p>
                                                <p className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">{member.role}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </motion.div>
                        </>
                    )}
                </div>

                {/* 4. Recent Activity - Combined Table & Card List */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                    className="overflow-hidden rounded-2xl border border-white/5 bg-zinc-900/50 backdrop-blur-md shadow-2xl"
                >
                    <div className="flex items-center justify-between border-b border-white/5 p-5 sm:p-6">
                        <h3 className="text-base sm:text-lg font-semibold text-white">Recent Activity</h3>

                    </div>

                    {isLoading ? (
                        <div className="p-px">
                            <TableSkeleton />
                        </div>
                    ) : (
                        <>
                            {/* Desktop View: Table */}
                            <div className="hidden md:block overflow-x-auto">
                                <table className="w-full text-left text-sm text-gray-400">
                                    <thead className="bg-white/5 text-xs uppercase text-gray-500">
                                        <tr>
                                            <th className="px-6 py-4 font-semibold">Ticket ID</th>
                                            <th className="px-6 py-4 font-semibold">Subject</th>
                                            <th className="px-6 py-4 font-semibold">Department</th>
                                            <th className="px-6 py-4 font-semibold">Status</th>
                                            <th className="px-6 py-4 font-semibold">Time</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/5">
                                        {recentTickets.map((item) => (
                                            <tr
                                                key={item._id}
                                                onClick={() => setSelectedTicket(item)}
                                                className="transition-all hover:bg-white/5 group cursor-pointer"
                                            >
                                                <td className="px-6 py-4 font-mono text-xs text-white group-hover:text-blue-400 transition-colors">{item._id.slice(-6)}</td>
                                                <td className="px-6 py-4 truncate max-w-[200px] text-gray-300 group-hover:text-white transition-colors font-medium" title={item.subject}>{item.subject}</td>
                                                <td className="px-6 py-4">
                                                    <span className="rounded-lg bg-zinc-800 px-2 py-1 text-[10px] font-bold text-gray-400">
                                                        {item.department}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span
                                                        className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[10px] sm:text-xs font-medium ${getStatusColor(item.status)}`}
                                                    >
                                                        {item.status}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-gray-500 whitespace-nowrap">{new Date(item.createdAt).toLocaleDateString()}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Mobile View: Card List */}
                            <div className="block md:hidden divide-y divide-white/5">
                                {recentTickets.map((item) => (
                                    <div
                                        key={item._id}
                                        onClick={() => setSelectedTicket(item)}
                                        className="p-5 flex flex-col gap-4 active:bg-white/5 transition-colors cursor-pointer"
                                    >
                                        <div className="flex items-start justify-between">
                                            <div className="flex flex-col gap-1">
                                                <span className="font-mono text-[10px] text-gray-500 uppercase tracking-tighter">#{item._id.slice(-6)}</span>
                                                <h4 className="text-sm font-bold text-white leading-tight line-clamp-2">{item.subject}</h4>
                                            </div>
                                            <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${getStatusColor(item.status)}`}>
                                                {item.status}
                                            </span>
                                        </div>

                                        <div className="flex items-center justify-between mt-1">
                                            <div className="flex items-center gap-3">
                                                <span className="rounded-lg bg-zinc-800 px-2 py-1 text-[10px] font-bold text-gray-400 uppercase">
                                                    {item.department}
                                                </span>
                                                <span className="text-[10px] text-gray-500 flex items-center gap-1 font-medium">
                                                    <FiClock className="h-3 w-3" />
                                                    {new Date(item.createdAt).toLocaleDateString()}
                                                </span>
                                            </div>
                                            <button className="text-[10px] font-black uppercase text-blue-500 flex items-center gap-1">
                                                Details <FiArrowUp className="rotate-45" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </>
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
                                                <FiHash className="text-gray-600" /> {selectedTicket._id.slice(-6)}
                                            </span>
                                            <span className={`rounded-full border px-2 py-0.5 text-[10px] sm:text-xs font-medium ${getStatusColor(selectedTicket.status)}`}>
                                                {selectedTicket.status}
                                            </span>
                                            <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${getPriorityColor(selectedTicket.priority || 'Medium')} bg-opacity-20`}>
                                                {selectedTicket.priority || 'Medium'}
                                            </span>
                                        </div>
                                        <h2 className="text-xl sm:text-2xl font-bold text-white leading-tight">
                                            {selectedTicket.subject}
                                        </h2>
                                    </div>

                                    {/* Modal Body */}
                                    <div className="p-6 sm:p-8 space-y-6 overflow-y-auto custom-scrollbar flex-1">

                                        {/* Description */}
                                        <div className="space-y-2">
                                            <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wider">Description</h3>
                                            <p className="text-gray-300 leading-relaxed text-sm sm:text-base whitespace-pre-wrap">
                                                {selectedTicket.description || "No description available."}
                                            </p>
                                        </div>

                                        {/* Meta Grid */}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 pt-4 border-t border-white/5">

                                            <div className="space-y-1">
                                                <h4 className="flex items-center gap-2 text-xs font-medium text-gray-500">
                                                    <FiUsers /> Department
                                                </h4>
                                                <p className="text-sm sm:text-base text-white font-medium">{selectedTicket.department}</p>
                                            </div>

                                            <div className="space-y-1">
                                                <h4 className="flex items-center gap-2 text-xs font-medium text-gray-500">
                                                    <FiUser /> Created By
                                                </h4>
                                                <p className="text-sm sm:text-base text-white font-medium">
                                                    {selectedTicket.createdBy?.username || 'System'}
                                                </p>
                                            </div>

                                            <div className="space-y-1">
                                                <h4 className="flex items-center gap-2 text-xs font-medium text-gray-500">
                                                    <FiCalendar /> Date Created
                                                </h4>
                                                <p className="text-sm sm:text-base text-white font-medium">
                                                    {new Date(selectedTicket.createdAt).toLocaleString()}
                                                </p>
                                            </div>

                                            {selectedTicket.assignee && (
                                                <div className="space-y-1">
                                                    <h4 className="flex items-center gap-2 text-xs font-medium text-gray-500">
                                                        <FiUser /> Assignee
                                                    </h4>
                                                    <p className="text-sm sm:text-base text-white font-medium">{selectedTicket.assignee.username}</p>
                                                </div>
                                            )}

                                        </div>
                                    </div>

                                    {/* Modal Footer */}
                                    <div className="border-t border-white/5 bg-black/40 p-4 sm:px-8 shrink-0">
                                        <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
                                            <div className="flex gap-2 flex-wrap items-center">
                                                {/* Access control: only admin OR assigned user can act */}
                                                {(() => {
                                                    const isAdmin = user?.role === 'admin';
                                                    const assigneeUsername = selectedTicket.assignee?.username || selectedTicket.assignee;
                                                    const isAssignee = assigneeUsername && user?.username === assigneeUsername;
                                                    const canAct = isAdmin || isAssignee;

                                                    if (selectedTicket.isRequest) {
                                                        return (
                                                            <button
                                                                onClick={() => router.push('/requests')}
                                                                className="flex-1 sm:flex-none flex items-center justify-center gap-2 rounded-xl bg-orange-500/10 px-4 py-2.5 text-sm font-medium text-orange-400 hover:bg-orange-500/20 transition-colors"
                                                            >
                                                                Go to Approval
                                                            </button>
                                                        );
                                                    }

                                                    if (!canAct) {
                                                        return (
                                                            <span className="flex items-center gap-2 text-xs text-gray-500 border border-white/5 rounded-xl px-4 py-2.5 bg-white/[0.02]">
                                                                🔒 Only the assigned agent or admin can update this ticket
                                                            </span>
                                                        );
                                                    }

                                                    return (
                                                        <>
                                                            {selectedTicket.status !== 'done' && (
                                                                <button
                                                                    onClick={() => handleUpdateStatus(selectedTicket._id, 'Done')}
                                                                    disabled={updatingParams.id === selectedTicket._id}
                                                                    className="flex-1 sm:flex-none flex items-center justify-center gap-2 rounded-xl bg-green-500/10 px-4 py-2.5 text-sm font-medium text-green-400 hover:bg-green-500/20 transition-colors disabled:opacity-50"
                                                                >
                                                                    <FiCheckCircle /> Mark as Done
                                                                </button>
                                                            )}
                                                            {selectedTicket.status !== 'in_progress' && selectedTicket.status !== 'done' && (
                                                                <button
                                                                    onClick={() => handleUpdateStatus(selectedTicket._id, 'In Progress')}
                                                                    disabled={updatingParams.id === selectedTicket._id}
                                                                    className="flex-1 sm:flex-none flex items-center justify-center gap-2 rounded-xl bg-blue-500/10 px-4 py-2.5 text-sm font-medium text-blue-400 hover:bg-blue-500/20 transition-colors disabled:opacity-50"
                                                                >
                                                                    Start Working
                                                                </button>
                                                            )}
                                                        </>
                                                    );
                                                })()}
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

