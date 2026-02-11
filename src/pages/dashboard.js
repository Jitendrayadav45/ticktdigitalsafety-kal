import Layout from "@/components/Layout";
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { motion } from "framer-motion";
import {
    FiFileText,
    FiClock,
    FiCheckCircle,
    FiAlertTriangle,
    FiUsers,
    FiActivity,
    FiArrowUp,
    FiArrowDown,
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
import useSWR from 'swr';

const fetcher = (...args) => fetch(...args).then(res => res.json());



const getStatusColor = (status) => {
    switch (status) {
        case "New": return "bg-blue-500/10 text-blue-400 border-blue-500/20";
        case "In Progress": return "bg-yellow-500/10 text-yellow-400 border-yellow-500/20";
        case "Review": return "bg-purple-500/10 text-purple-400 border-purple-500/20";
        case "Done": return "bg-green-500/10 text-green-400 border-green-500/20";
        case "Pending Approval": return "bg-orange-500/10 text-orange-400 border-orange-500/20";
        default: return "bg-gray-500/10 text-gray-400 border-gray-500/20";
    }
};

// --- MOCKED DATA ---
const KPI_DATA = [
    {
        label: "Total Tickets",
        value: "142",
        icon: FiFileText,
        color: "bg-blue-500",
        trend: "+12%",
        trendUp: true,
    },
    {
        label: "Pending",
        value: "28",
        icon: FiClock,
        color: "bg-yellow-500",
        trend: "-5%",
        trendUp: false,
    },
    {
        label: "Completed",
        value: "105",
        icon: FiCheckCircle,
        color: "bg-green-500",
        trend: "+18%",
        trendUp: true,
    },
    {
        label: "SLA Breaches",
        value: "3",
        icon: FiAlertTriangle,
        color: "bg-red-500",
        trend: "+1",
        trendUp: false,
    },
];

const CHART_DATA = [
    { name: "IT", tickets: 65 },
    { name: "Ops", tickets: 45 },
    { name: "Social", tickets: 20 },
    { name: "HR", tickets: 12 },
];

const RECENT_ACTIVITY = [
    {
        id: "T-1024",
        title: "Server Down in US-East",
        dept: "IT",
        status: "In Progress",
        time: "2 mins ago",
        statusColor: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    },
    {
        id: "T-1023",
        title: "New Employee Onboarding",
        dept: "HR",
        status: "New",
        time: "15 mins ago",
        statusColor: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
    },
    {
        id: "T-1022",
        title: "Q4 Marketing Assets",
        dept: "Social",
        status: "Review",
        time: "1 hour ago",
        statusColor: "bg-purple-500/10 text-purple-400 border-purple-500/20",
    },
    {
        id: "T-1021",
        title: "Payroll Discrepancy",
        dept: "Ops",
        status: "Done",
        time: "3 hours ago",
        statusColor: "bg-green-500/10 text-green-400 border-green-500/20",
    },
    {
        id: "T-1020",
        title: "Wifi Connectivity Issues",
        dept: "IT",
        status: "Done",
        time: "5 hours ago",
        statusColor: "bg-green-500/10 text-green-400 border-green-500/20",
    },
];

const TEAM_MEMBERS = [
    { name: "Admin One", role: "Creator", online: true },
    { name: "Admin Two", role: "Creator", online: false },
    { name: "User One", role: "Requester", online: true },
    { name: "User Two", role: "Requester", online: true },
    { name: "User Three", role: "Requester", online: false },
    { name: "User Four", role: "Requester", online: true },
    { name: "User Five", role: "Requester", online: false },
    { name: "User Six", role: "Requester", online: false },
];

export default function Dashboard() {
    const router = useRouter();
    const [user, setUser] = useState(null);
    const [isLoaded, setIsLoaded] = useState(false);

    // --- Auth Check ---
    const [stats, setStats] = useState({
        total: 0,
        pending: 0,
        completed: 0,
        breaches: 0,
        avgResolutionTime: 0,
        breachRate: 0
    });
    const [chartData, setChartData] = useState([]);
    const [recentTickets, setRecentTickets] = useState([]);
    const [activeTeam, setActiveTeam] = useState([]);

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
            avgResolutionTime = Math.round(totalTimeMs / (1000 * 60 * 60)); // Hours
        }

        setStats({
            total,
            pending,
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
        const fiveMinsAgo = new Date(now.getTime() - 5 * 60 * 1000);
        const formattedUsers = users.map(u => ({
            name: u.username,
            role: u.role,
            online: u.lastActiveAt ? new Date(u.lastActiveAt) > fiveMinsAgo : false
        }));
        setActiveTeam(formattedUsers);

    }, [ticketData, userData]);

    if (!isLoaded) return null;

    return (
        <Layout title="Dashboard | Ticketing System">
            <div className="space-y-8">

                {/* 1. Header */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col gap-1"
                >
                    <h1 className="text-3xl font-bold tracking-tight">Operations Overview</h1>
                    <p className="text-gray-400">Welcome back, {user?.username}.</p>
                </motion.div>

                {/* 2. KPI Cards */}
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="group relative overflow-hidden rounded-2xl border border-white/5 bg-zinc-900/50 p-6 backdrop-blur-md transition-all hover:border-white/10 hover:bg-zinc-900/80"
                    >
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-400">Total Tickets</p>
                                <h3 className="mt-2 text-3xl font-bold text-white">{stats.total}</h3>
                            </div>
                            <div className="rounded-xl p-3 bg-blue-500 bg-opacity-10">
                                <FiFileText className="h-6 w-6 text-white" />
                            </div>
                        </div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                        className="group relative overflow-hidden rounded-2xl border border-white/5 bg-zinc-900/50 p-6 backdrop-blur-md transition-all hover:border-white/10 hover:bg-zinc-900/80"
                    >
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-400">Pending</p>
                                <h3 className="mt-2 text-3xl font-bold text-white">{stats.pending}</h3>
                            </div>
                            <div className="rounded-xl p-3 bg-yellow-500 bg-opacity-10">
                                <FiClock className="h-6 w-6 text-white" />
                            </div>
                        </div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        className="group relative overflow-hidden rounded-2xl border border-white/5 bg-zinc-900/50 p-6 backdrop-blur-md transition-all hover:border-white/10 hover:bg-zinc-900/80"
                    >
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-400">Completed</p>
                                <h3 className="mt-2 text-3xl font-bold text-white">{stats.completed}</h3>
                            </div>
                            <div className="rounded-xl p-3 bg-green-500 bg-opacity-10">
                                <FiCheckCircle className="h-6 w-6 text-white" />
                            </div>
                        </div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 }}
                        className="group relative overflow-hidden rounded-2xl border border-white/5 bg-zinc-900/50 p-6 backdrop-blur-md transition-all hover:border-white/10 hover:bg-zinc-900/80"
                    >
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-400">Avg Resolution</p>
                                <h3 className="mt-2 text-3xl font-bold text-white">{stats.avgResolutionTime}h</h3>
                            </div>
                            <div className="rounded-xl p-3 bg-purple-500 bg-opacity-10">
                                <FiActivity className="h-6 w-6 text-white" />
                            </div>
                        </div>
                    </motion.div>
                </div>

                {/* 2.5. SLA Breach Rate (New Row) */}
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.4 }}
                        className="group relative overflow-hidden rounded-2xl border border-white/5 bg-zinc-900/50 p-6 backdrop-blur-md transition-all hover:border-white/10 hover:bg-zinc-900/80"
                    >
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-400">SLA Breach Rate</p>
                                <h3 className="mt-2 text-3xl font-bold text-white">{stats.breachRate}%</h3>
                            </div>
                            <div className="rounded-xl p-3 bg-red-500 bg-opacity-10">
                                <FiAlertTriangle className="h-6 w-6 text-white" />
                            </div>
                        </div>
                        <div className="mt-2 text-sm text-gray-400">
                            {stats.breaches} total breaches
                        </div>
                    </motion.div>
                </div>

                {/* 3. Charts & Activity Grid */}
                <div className="grid gap-6 lg:grid-cols-3">

                    {/* Ticket Volume Chart */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.2 }}
                        className="rounded-2xl border border-white/5 bg-zinc-900/50 p-6 backdrop-blur-md lg:col-span-2"
                    >
                        <div className="mb-6 flex items-center justify-between">
                            <h3 className="text-lg font-semibold">Broad Ticket Volume</h3>
                            <div className="flex gap-2">
                                <span className="h-3 w-3 rounded-full bg-blue-500"></span>
                                <span className="text-xs text-gray-400">Tickets</span>
                            </div>
                        </div>
                        <div className="h-64 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={chartData}>
                                    <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
                                    <XAxis
                                        dataKey="name"
                                        stroke="#525252"
                                        tick={{ fill: "#a3a3a3" }}
                                        axisLine={false}
                                        tickLine={false}
                                    />
                                    <YAxis
                                        stroke="#525252"
                                        tick={{ fill: "#a3a3a3" }}
                                        axisLine={false}
                                        tickLine={false}
                                    />
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: "#18181b",
                                            border: "1px solid #27272a",
                                            borderRadius: "8px",
                                        }}
                                        itemStyle={{ color: "#fff" }}
                                        cursor={{ fill: "transparent" }}
                                    />
                                    <Bar dataKey="tickets" radius={[4, 4, 0, 0]}>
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
                        className="flex flex-col rounded-2xl border border-white/5 bg-zinc-900/50 p-6 backdrop-blur-md"
                    >
                        <h3 className="mb-6 text-lg font-semibold">Active Team</h3>
                        <div className="grid flex-1 grid-cols-2 gap-4 overflow-y-auto pr-2">
                            {activeTeam.map((member, idx) => (
                                <div
                                    key={idx}
                                    className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/5 p-3"
                                >
                                    <div className="relative">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-800 font-bold text-gray-400">
                                            {member.name.charAt(0)}
                                        </div>
                                        <span
                                            className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-zinc-900 ${member.online ? "bg-green-500" : "bg-gray-600"
                                                }`}
                                        />
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-white">{member.name}</p>
                                        <p className="text-xs text-gray-500">{member.role}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                </div>

                {/* 4. Recent Activity */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                    className="overflow-hidden rounded-2xl border border-white/5 bg-zinc-900/50 backdrop-blur-md"
                >
                    <div className="border-b border-white/5 p-6">
                        <h3 className="text-lg font-semibold">Recent Activity</h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm text-gray-400">
                            <thead className="bg-white/5 text-xs uppercase text-gray-500">
                                <tr>
                                    <th className="px-6 py-4 font-medium">Ticket ID</th>
                                    <th className="px-6 py-4 font-medium">Subject</th>
                                    <th className="px-6 py-4 font-medium">Department</th>
                                    <th className="px-6 py-4 font-medium">Status</th>
                                    <th className="px-6 py-4 font-medium">Time</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {recentTickets.map((item) => (
                                    <tr key={item._id} className="transition-colors hover:bg-white/5">
                                        <td className="px-6 py-4 font-medium text-white">{item._id}</td>
                                        <td className="px-6 py-4">{item.subject}</td>
                                        <td className="px-6 py-4">{item.department}</td>
                                        <td className="px-6 py-4">
                                            <span
                                                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${getStatusColor(item.status)}`}
                                            >
                                                {item.status}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-gray-500">{new Date(item.createdAt).toLocaleDateString()}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </motion.div>

            </div>
        </Layout>
    );
}

