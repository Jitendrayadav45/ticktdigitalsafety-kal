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
    FiUsers,
    FiArrowUpRight,
    FiX,
    FiHash,
    FiCalendar,
    FiUser,
    FiLoader,
    FiActivity,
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
        case "In Progress":
        case "in_progress": return "bg-blue-500/10 text-blue-400 border-blue-500/20";
        case "Review": return "bg-purple-500/10 text-purple-400 border-purple-500/20";
        case "Done":
        case "done": return "bg-green-500/10 text-green-400 border-green-500/20";
        case "Pending Approval": return "bg-orange-500/10 text-orange-400 border-orange-500/20";
        default: return "bg-gray-500/10 text-gray-400 border-gray-500/20";
    }
};

const getPriorityColor = (priority) => {
    switch (priority) {
        case "Critical": return "bg-red-500/20 text-red-400 border-red-500/30";
        case "High": return "bg-orange-500/20 text-orange-400 border-orange-500/30";
        case "Medium": return "bg-cyan-500/20 text-cyan-400 border-cyan-500/30";
        case "Low": return "bg-gray-500/20 text-gray-400 border-gray-500/30";
        default: return "bg-gray-500/20 text-gray-400 border-gray-500/30";
    }
};

const formatStatus = (s) => {
    if (s === 'in_progress') return 'In Progress';
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
};

const KPI_CARDS = (stats) => [
    {
        label: "Total Tickets",
        value: stats.total,
        icon: FiFileText,
        gradient: "from-blue-600/20 to-blue-500/5",
        iconBg: "bg-blue-500/15",
        iconColor: "text-blue-400",
        border: "border-blue-500/10",
    },
    {
        label: "Pending",
        value: stats.pending,
        icon: FiClock,
        gradient: "from-yellow-600/20 to-yellow-500/5",
        iconBg: "bg-yellow-500/15",
        iconColor: "text-yellow-400",
        border: "border-yellow-500/10",
    },
    {
        label: "In Progress",
        value: stats.inProgress,
        icon: FiLoader,
        gradient: "from-purple-600/20 to-purple-500/5",
        iconBg: "bg-purple-500/15",
        iconColor: "text-purple-400",
        border: "border-purple-500/10",
    },
    {
        label: "Completed",
        value: stats.completed,
        icon: FiCheckCircle,
        gradient: "from-green-600/20 to-green-500/5",
        iconBg: "bg-green-500/15",
        iconColor: "text-green-400",
        border: "border-green-500/10",
    },
];

const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
        return (
            <div className="rounded-xl border border-white/10 bg-zinc-900 px-4 py-3 shadow-2xl text-sm">
                <p className="font-semibold text-white mb-1">{label}</p>
                <p className="text-blue-400">{payload[0].value} tickets</p>
            </div>
        );
    }
    return null;
};

export default function Dashboard() {
    const router = useRouter();
    const [user, setUser] = useState(null);
    const [isLoaded, setIsLoaded] = useState(false);

    const [stats, setStats] = useState({
        total: 0, pending: 0, completed: 0, inProgress: 0,
    });
    const [chartData, setChartData] = useState([]);
    const [recentTickets, setRecentTickets] = useState([]);
    const [activeTeam, setActiveTeam] = useState([]);

    const [selectedTicket, setSelectedTicket] = useState(null);
    const [updatingParams, setUpdatingParams] = useState({ id: null, status: null });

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
                    try {
                        await fetch('/api/users/ping', { method: 'POST' });
                    } catch (err) {
                        console.error("Heartbeat failed", err);
                    }
                }
            } catch (e) {
                router.replace("/");
            }
        };
        checkSession();
    }, [router]);

    const { data: ticketData } = useSWR(isLoaded ? '/api/tickets/list' : null, fetcher, { refreshInterval: 5000 });
    const { data: userData } = useSWR(isLoaded ? '/api/users/list' : null, fetcher, { refreshInterval: 10000 });

    useEffect(() => {
        if (!ticketData || !userData) return;

        const tickets = ticketData.data || [];
        const users = userData.data || [];

        const total = tickets.length;
        const pending = tickets.filter(t => t.status === 'new' || t.status === 'Pending Approval').length;
        const inProgress = tickets.filter(t => t.status === 'in_progress').length;
        const completed = tickets.filter(t => t.status === 'done').length;

        setStats({ total, pending, inProgress, completed });

        const deptCounts = {};
        tickets.forEach(t => {
            if (t.department) {
                deptCounts[t.department] = (deptCounts[t.department] || 0) + 1;
            }
        });
        setChartData(Object.keys(deptCounts).map(dept => ({ name: dept, tickets: deptCounts[dept] })));
        setRecentTickets(tickets.slice(0, 5));

        const now = new Date();
        const twoMinsAgo = new Date(now.getTime() - 2 * 60 * 1000);
        const formattedUsers = users.map(u => ({
            name: u.username,
            role: u.role,
            online: u.lastActiveAt ? new Date(u.lastActiveAt) > twoMinsAgo : false,
        })).sort((a, b) => (a.online === b.online ? 0 : a.online ? -1 : 1));

        setActiveTeam(formattedUsers);
    }, [ticketData, userData]);

    const handleUpdateStatus = async (ticketId, newStatus) => {
        setUpdatingParams({ id: ticketId, status: newStatus });
        try {
            const res = await fetch('/api/tickets/update', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ticketId,
                    status: newStatus.toLowerCase() === 'in progress' ? 'in_progress' : newStatus.toLowerCase(),
                }),
            });
            if (res.ok) {
                mutate('/api/tickets/list');
                toast.success(`Status updated to ${newStatus}`);
                if (selectedTicket && selectedTicket._id === ticketId) {
                    setSelectedTicket(prev => ({ ...prev, status: newStatus }));
                }
            } else {
                toast.error("Failed to update status");
            }
        } catch (error) {
            toast.error("Network error");
        } finally {
            setUpdatingParams({ id: null, status: null });
        }
    };

    const isLoading = !ticketData || !userData;
    if (!isLoaded) return null;

    const kpiCards = KPI_CARDS(stats);
    const CHART_COLORS = ["#3b82f6", "#6366f1", "#8b5cf6", "#06b6d4", "#10b981"];

    return (
        <Layout title="Dashboard | Ticketing System">
            <div className="space-y-6 lg:space-y-8">

                {/* ── Header ── */}
                <motion.div
                    initial={{ opacity: 0, y: -16 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center justify-between"
                >
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                            Operations Overview
                        </h1>
                        <p className="mt-1 text-sm text-gray-400">
                            Welcome back, <span className="text-white font-medium">{user?.username}</span>.
                        </p>
                    </div>
                    <img
                        src="/logo.png"
                        alt="Logo"
                        className="h-10 w-auto object-contain opacity-70 hidden sm:block"
                    />
                </motion.div>

                {/* ── KPI Cards ── */}
                <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                    {isLoading
                        ? [...Array(4)].map((_, i) => <KPICardSkeleton key={i} />)
                        : kpiCards.map((card, i) => {
                            const Icon = card.icon;
                            return (
                                <motion.div
                                    key={card.label}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: i * 0.07 }}
                                    className={`relative overflow-hidden rounded-2xl border ${card.border} bg-gradient-to-br ${card.gradient} p-4 sm:p-5 backdrop-blur-md transition-all hover:scale-[1.02] hover:shadow-xl cursor-default`}
                                >
                                    {/* Glow blob */}
                                    <div className={`absolute -top-6 -right-6 h-20 w-20 rounded-full ${card.iconBg} blur-2xl opacity-60`} />
                                    <div className="relative flex items-start justify-between gap-2">
                                        <div>
                                            <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-widest text-gray-400">
                                                {card.label}
                                            </p>
                                            <p className="mt-2 text-3xl sm:text-4xl font-black text-white leading-none">
                                                {card.value}
                                            </p>
                                        </div>
                                        <div className={`shrink-0 rounded-xl p-2.5 ${card.iconBg}`}>
                                            <Icon className={`h-5 w-5 ${card.iconColor}`} />
                                        </div>
                                    </div>
                                </motion.div>
                            );
                        })
                    }
                </div>

                {/* ── Chart + Team ── */}
                <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
                    {isLoading ? (
                        <>
                            <div className="lg:col-span-2"><ChartSkeleton /></div>
                            <TeamSkeleton />
                        </>
                    ) : (
                        <>
                            {/* Ticket Volume Chart */}
                            <motion.div
                                initial={{ opacity: 0, scale: 0.97 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: 0.15 }}
                                className="rounded-2xl border border-white/5 bg-zinc-900/60 p-5 sm:p-6 backdrop-blur-md lg:col-span-2 shadow-xl"
                            >
                                <div className="mb-5 flex items-center justify-between">
                                    <div>
                                        <h3 className="text-base font-semibold text-white">Ticket Volume</h3>
                                        <p className="text-xs text-gray-500 mt-0.5">By department</p>
                                    </div>
                                    <div className="flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/10 px-3 py-1">
                                        <span className="h-2 w-2 rounded-full bg-blue-400" />
                                        <span className="text-[11px] font-medium text-blue-400">Tickets</span>
                                    </div>
                                </div>
                                <div className="h-56 sm:h-64 w-full">
                                    {chartData.length > 0 ? (
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={chartData} barCategoryGap="30%">
                                                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                                                <XAxis
                                                    dataKey="name"
                                                    stroke="#3f3f46"
                                                    tick={{ fill: "#71717a", fontSize: 11 }}
                                                    axisLine={false}
                                                    tickLine={false}
                                                />
                                                <YAxis
                                                    stroke="#3f3f46"
                                                    tick={{ fill: "#71717a", fontSize: 11 }}
                                                    axisLine={false}
                                                    tickLine={false}
                                                    allowDecimals={false}
                                                />
                                                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)', radius: 8 }} />
                                                <Bar dataKey="tickets" radius={[8, 8, 0, 0]} maxBarSize={56}>
                                                    {chartData.map((_, index) => (
                                                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                                                    ))}
                                                </Bar>
                                            </BarChart>
                                        </ResponsiveContainer>
                                    ) : (
                                        <div className="flex h-full items-center justify-center text-sm text-gray-500">
                                            No ticket data yet
                                        </div>
                                    )}
                                </div>
                            </motion.div>

                            {/* Active Team */}
                            <motion.div
                                initial={{ opacity: 0, scale: 0.97 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: 0.22 }}
                                className="flex flex-col rounded-2xl border border-white/5 bg-zinc-900/60 p-5 sm:p-6 backdrop-blur-md shadow-xl"
                            >
                                <div className="mb-4 flex items-center justify-between">
                                    <div>
                                        <h3 className="text-base font-semibold text-white">Active Team</h3>
                                        <p className="text-xs text-gray-500 mt-0.5">{activeTeam.filter(m => m.online).length} online now</p>
                                    </div>
                                    <span className="flex items-center gap-1.5 rounded-full border border-green-500/20 bg-green-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-green-400">
                                        <span className="h-1.5 w-1.5 rounded-full bg-green-400 animate-pulse" />
                                        Live
                                    </span>
                                </div>
                                <div className="flex-1 space-y-2 overflow-y-auto max-h-56 lg:max-h-none pr-1 custom-scrollbar">
                                    {activeTeam.length === 0 && (
                                        <p className="text-sm text-gray-500 text-center py-6">No team members</p>
                                    )}
                                    {activeTeam.map((member, idx) => (
                                        <div
                                            key={idx}
                                            className="flex items-center gap-3 rounded-xl border border-white/[0.04] bg-white/[0.03] p-3 transition-all hover:bg-white/[0.07]"
                                        >
                                            <div className="relative shrink-0">
                                                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-800 text-sm font-bold text-white border border-white/5">
                                                    {member.name.charAt(0).toUpperCase()}
                                                </div>
                                                <span
                                                    className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-zinc-900 ${member.online ? "bg-green-500 shadow-[0_0_6px_rgba(34,197,94,0.6)]" : "bg-zinc-600"}`}
                                                />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-medium text-white" title={member.name}>
                                                    {member.name}
                                                </p>
                                                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
                                                    {member.role}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </motion.div>
                        </>
                    )}
                </div>

                {/* ── Recent Activity ── */}
                <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="overflow-hidden rounded-2xl border border-white/5 bg-zinc-900/60 backdrop-blur-md shadow-2xl"
                >
                    {/* Section Header */}
                    <div className="flex items-center justify-between border-b border-white/5 px-5 py-4 sm:px-6">
                        <div>
                            <h3 className="text-base font-semibold text-white">Recent Activity</h3>
                            <p className="text-xs text-gray-500 mt-0.5">Last 5 tickets</p>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                            <FiActivity className="h-4 w-4" />
                            Live data
                        </div>
                    </div>

                    {isLoading ? (
                        <div className="p-px"><TableSkeleton /></div>
                    ) : recentTickets.length === 0 ? (
                        <div className="flex flex-col items-center justify-center gap-2 py-16 text-gray-500">
                            <FiFileText className="h-10 w-10 opacity-30" />
                            <p className="text-sm">No tickets yet</p>
                        </div>
                    ) : (
                        <>
                            {/* Desktop Table */}
                            <div className="hidden md:block overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead>
                                        <tr className="border-b border-white/5 bg-white/[0.02]">
                                            <th className="px-6 py-3.5 text-[10px] font-bold uppercase tracking-widest text-gray-500">Ticket ID</th>
                                            <th className="px-6 py-3.5 text-[10px] font-bold uppercase tracking-widest text-gray-500">Subject</th>
                                            <th className="px-6 py-3.5 text-[10px] font-bold uppercase tracking-widest text-gray-500">Department</th>
                                            <th className="px-6 py-3.5 text-[10px] font-bold uppercase tracking-widest text-gray-500">Status</th>
                                            <th className="px-6 py-3.5 text-[10px] font-bold uppercase tracking-widest text-gray-500">Date</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/[0.04]">
                                        {recentTickets.map((item) => (
                                            <tr
                                                key={item._id}
                                                onClick={() => setSelectedTicket(item)}
                                                className="group cursor-pointer transition-colors hover:bg-white/[0.03]"
                                            >
                                                <td className="px-6 py-4 font-mono text-xs font-medium text-blue-400 group-hover:text-blue-300 transition-colors">
                                                    #{item._id.slice(-6).toUpperCase()}
                                                </td>
                                                <td className="px-6 py-4 max-w-[220px] truncate font-medium text-gray-300 group-hover:text-white transition-colors" title={item.subject}>
                                                    {item.subject}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className="rounded-lg border border-white/5 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-gray-400">
                                                        {item.department}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getStatusColor(item.status)}`}>
                                                        {formatStatus(item.status)}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-xs text-gray-500 whitespace-nowrap">
                                                    {new Date(item.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Mobile Cards */}
                            <div className="block md:hidden divide-y divide-white/[0.04]">
                                {recentTickets.map((item) => (
                                    <div
                                        key={item._id}
                                        onClick={() => setSelectedTicket(item)}
                                        className="flex flex-col gap-3 p-4 active:bg-white/5 transition-colors cursor-pointer"
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex-1 min-w-0">
                                                <span className="font-mono text-[10px] font-bold text-blue-400 tracking-wider">
                                                    #{item._id.slice(-6).toUpperCase()}
                                                </span>
                                                <h4 className="mt-0.5 text-sm font-semibold text-white leading-snug line-clamp-2">
                                                    {item.subject}
                                                </h4>
                                            </div>
                                            <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${getStatusColor(item.status)}`}>
                                                {formatStatus(item.status)}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <span className="rounded-lg border border-white/5 bg-white/5 px-2 py-0.5 text-[10px] font-bold text-gray-400 uppercase">
                                                    {item.department}
                                                </span>
                                                <span className="flex items-center gap-1 text-[10px] text-gray-500 font-medium">
                                                    <FiCalendar className="h-3 w-3" />
                                                    {new Date(item.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                                                </span>
                                            </div>
                                            <span className="flex items-center gap-0.5 text-[10px] font-bold text-blue-500 uppercase">
                                                View <FiArrowUpRight className="h-3 w-3" />
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}
                </motion.div>

                {/* ── Ticket Detail Modal ── */}
                <AnimatePresence>
                    {selectedTicket && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setSelectedTicket(null)}
                            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
                        >
                            <motion.div
                                initial={{ y: 40, opacity: 0, scale: 0.97 }}
                                animate={{ y: 0, opacity: 1, scale: 1 }}
                                exit={{ y: 40, opacity: 0, scale: 0.97 }}
                                transition={{ type: "spring", damping: 28, stiffness: 280 }}
                                onClick={(e) => e.stopPropagation()}
                                className="relative w-full sm:max-w-2xl max-h-[92vh] sm:max-h-[88vh] overflow-hidden rounded-t-3xl sm:rounded-2xl border border-white/10 bg-zinc-950 shadow-2xl flex flex-col"
                            >
                                {/* Drag handle (mobile) */}
                                <div className="sm:hidden flex justify-center pt-3 pb-1">
                                    <div className="h-1 w-10 rounded-full bg-white/20" />
                                </div>

                                {/* Close Button */}
                                <button
                                    onClick={() => setSelectedTicket(null)}
                                    className="absolute right-4 top-4 z-10 rounded-full p-2 text-gray-400 hover:bg-white/10 hover:text-white transition-colors"
                                >
                                    <FiX size={18} />
                                </button>

                                {/* Modal Header */}
                                <div className="border-b border-white/5 bg-white/[0.03] px-6 pt-4 pb-5 sm:px-8 sm:pt-6 shrink-0">
                                    <div className="flex flex-wrap items-center gap-2 mb-3">
                                        <span className="font-mono text-xs text-gray-500 flex items-center gap-1">
                                            <FiHash className="text-gray-600" />
                                            {selectedTicket._id.slice(-6).toUpperCase()}
                                        </span>
                                        <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusColor(selectedTicket.status)}`}>
                                            {formatStatus(selectedTicket.status)}
                                        </span>
                                        <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getPriorityColor(selectedTicket.priority || 'Medium')}`}>
                                            {selectedTicket.priority || 'Medium'}
                                        </span>
                                    </div>
                                    <h2 className="text-lg sm:text-xl font-bold text-white leading-snug pr-10">
                                        {selectedTicket.subject}
                                    </h2>
                                </div>

                                {/* Modal Body */}
                                <div className="flex-1 overflow-y-auto custom-scrollbar px-6 sm:px-8 py-5 space-y-5">

                                    {/* Description */}
                                    <div>
                                        <h3 className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-2">Description</h3>
                                        <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap">
                                            {selectedTicket.description || "No description provided."}
                                        </p>
                                    </div>

                                    {/* Meta */}
                                    <div className="grid grid-cols-2 gap-3 pt-4 border-t border-white/5">
                                        <div className="rounded-xl border border-white/5 bg-white/[0.03] p-3">
                                            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-1">
                                                <FiUsers className="h-3 w-3" /> Department
                                            </p>
                                            <p className="text-sm font-semibold text-white">{selectedTicket.department}</p>
                                        </div>
                                        <div className="rounded-xl border border-white/5 bg-white/[0.03] p-3">
                                            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-1">
                                                <FiUser className="h-3 w-3" /> Created By
                                            </p>
                                            <p className="text-sm font-semibold text-white">{selectedTicket.createdBy?.username || 'System'}</p>
                                        </div>
                                        <div className="rounded-xl border border-white/5 bg-white/[0.03] p-3">
                                            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-1">
                                                <FiCalendar className="h-3 w-3" /> Date Created
                                            </p>
                                            <p className="text-sm font-semibold text-white">
                                                {new Date(selectedTicket.createdAt).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                            </p>
                                        </div>
                                        {selectedTicket.assignee && (
                                            <div className="rounded-xl border border-white/5 bg-white/[0.03] p-3">
                                                <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-1">
                                                    <FiUser className="h-3 w-3" /> Assignee
                                                </p>
                                                <p className="text-sm font-semibold text-white">
                                                    {selectedTicket.assignee?.username || selectedTicket.assignee}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Modal Footer */}
                                <div className="border-t border-white/5 bg-black/30 px-5 py-4 sm:px-8 shrink-0">
                                    <div className="flex flex-col-reverse sm:flex-row justify-between items-stretch sm:items-center gap-3">
                                        {/* Actions */}
                                        <div className="flex gap-2 flex-wrap">
                                            {(() => {
                                                const isAdmin = user?.role === 'admin';
                                                const assigneeUsername = selectedTicket.assignee?.username || selectedTicket.assignee;
                                                const isAssignee = assigneeUsername && user?.username === assigneeUsername;
                                                const canAct = isAdmin || isAssignee;

                                                if (selectedTicket.isRequest) {
                                                    return (
                                                        <button
                                                            onClick={() => router.push('/requests')}
                                                            className="flex-1 sm:flex-none flex items-center justify-center gap-2 rounded-xl bg-orange-500/10 border border-orange-500/20 px-4 py-2.5 text-sm font-semibold text-orange-400 hover:bg-orange-500/20 transition-colors"
                                                        >
                                                            Go to Approval
                                                        </button>
                                                    );
                                                }
                                                if (!canAct) {
                                                    return (
                                                        <span className="flex items-center gap-2 text-xs text-gray-500 border border-white/5 rounded-xl px-4 py-2.5 bg-white/[0.02]">
                                                            🔒 Only assigned agent or admin can update
                                                        </span>
                                                    );
                                                }
                                                return (
                                                    <>
                                                        {selectedTicket.status !== 'done' && (
                                                            <button
                                                                onClick={() => handleUpdateStatus(selectedTicket._id, 'Done')}
                                                                disabled={updatingParams.id === selectedTicket._id}
                                                                className="flex-1 sm:flex-none flex items-center justify-center gap-2 rounded-xl bg-green-500/10 border border-green-500/20 px-4 py-2.5 text-sm font-semibold text-green-400 hover:bg-green-500/20 transition-colors disabled:opacity-50"
                                                            >
                                                                <FiCheckCircle /> Mark as Done
                                                            </button>
                                                        )}
                                                        {selectedTicket.status !== 'in_progress' && selectedTicket.status !== 'done' && (
                                                            <button
                                                                onClick={() => handleUpdateStatus(selectedTicket._id, 'In Progress')}
                                                                disabled={updatingParams.id === selectedTicket._id}
                                                                className="flex-1 sm:flex-none flex items-center justify-center gap-2 rounded-xl bg-blue-500/10 border border-blue-500/20 px-4 py-2.5 text-sm font-semibold text-blue-400 hover:bg-blue-500/20 transition-colors disabled:opacity-50"
                                                            >
                                                                <FiLoader /> Start Working
                                                            </button>
                                                        )}
                                                    </>
                                                );
                                            })()}
                                        </div>
                                        <button
                                            onClick={() => setSelectedTicket(null)}
                                            className="sm:w-auto w-full rounded-xl border border-white/10 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
                                        >
                                            Close
                                        </button>
                                    </div>
                                </div>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </Layout>
    );
}
