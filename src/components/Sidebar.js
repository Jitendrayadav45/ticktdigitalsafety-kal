import Link from "next/link";
import { useRouter } from "next/router";
import {
    FiGrid,
    FiList,
    FiPlusSquare,
    FiLogOut,
    FiMenu,
    FiX,
    FiCheckCircle,
} from "react-icons/fi";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from 'react-toastify';
import Cookies from 'js-cookie';

const NAV_ITEMS = [
    { name: "Dashboard", href: "/dashboard", icon: FiGrid },
    { name: "All Tickets", href: "/tickets", icon: FiList },
    { name: "Approve Requests", href: "/requests", icon: FiCheckCircle, roles: ['admin'] },
    { name: "New Ticket", href: "/newticket", icon: FiPlusSquare },
];

export default function Sidebar() {
    const router = useRouter();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [userRole, setUserRole] = useState(null);

    useEffect(() => {
        setIsMobileMenuOpen(false);
    }, [router.asPath]);

    useEffect(() => {
        const storedSession = localStorage.getItem("ticketing_session");
        if (storedSession) {
            try {
                const user = JSON.parse(storedSession).user;
                setUserRole(user.role);
            } catch (e) {
                console.error("Failed to parse session", e);
            }
        }
    }, []);

    const handleLogout = () => {
        localStorage.removeItem("ticketing_session");
        Cookies.remove('ticketing_token');
        Cookies.remove('ticketing_token', { path: '/' });
        Cookies.set('ticketing_token', '', { expires: -1, path: '/' });
        toast.info("Logged out successfully");
        router.push("/");
    };

    const NavLink = ({ item }) => {
        const isActive = router.pathname === item.href;
        const Icon = item.icon;
        return (
            <Link
                href={item.href}
                className={`group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200 ${isActive
                        ? "bg-blue-500/15 border border-blue-500/20 text-white shadow-sm"
                        : "text-gray-400 hover:bg-white/5 hover:text-white border border-transparent"
                    }`}
            >
                <Icon
                    className={`h-4.5 w-4.5 shrink-0 transition-colors ${isActive ? "text-blue-400" : "text-gray-500 group-hover:text-gray-300"
                        }`}
                />
                {item.name}
                {isActive && (
                    <span className="ml-auto h-1.5 w-1.5 rounded-full bg-blue-400" />
                )}
            </Link>
        );
    };

    const SidebarContent = () => (
        <div className="flex h-full flex-col justify-between p-5">
            {/* Logo */}
            <div>
                <div className="flex items-center justify-between mb-8 px-1">
                    <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 rounded-xl bg-blue-500/20 flex items-center justify-center shrink-0">
                            <div className="h-3.5 w-3.5 rounded-full bg-blue-400" />
                        </div>
                        <span className="text-base font-bold tracking-tight text-white">
                            TicketMaster
                        </span>
                    </div>
                    {/* Close button – only shows inside mobile drawer */}
                    <button
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="md:hidden rounded-lg p-1.5 text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
                    >
                        <FiX size={18} />
                    </button>
                </div>

                {/* Nav label */}
                <p className="mb-2 px-3.5 text-[10px] font-bold uppercase tracking-widest text-gray-600">
                    Menu
                </p>

                {/* Navigation */}
                <nav className="space-y-1">
                    {NAV_ITEMS
                        .filter(item => !item.roles || (userRole && item.roles.includes(userRole)))
                        .map((item) => (
                            <NavLink key={item.href} item={item} />
                        ))}
                </nav>
            </div>

            {/* Logout */}
            <div className="border-t border-white/5 pt-4">
                <button
                    onClick={handleLogout}
                    className="group flex w-full items-center gap-3 rounded-xl border border-transparent px-3.5 py-2.5 text-sm font-medium text-gray-400 transition-all hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/10"
                >
                    <FiLogOut className="h-4.5 w-4.5 transition-colors group-hover:text-red-400" />
                    Sign Out
                </button>
            </div>
        </div>
    );

    return (
        <>
            {/* ── Mobile Hamburger ── */}
            <button
                onClick={() => setIsMobileMenuOpen(true)}
                aria-label="Open menu"
                className="fixed left-4 top-4 z-50 flex items-center justify-center rounded-xl border border-white/10 bg-zinc-900/80 p-2.5 text-white backdrop-blur-md shadow-lg md:hidden"
            >
                <FiMenu size={20} />
            </button>

            {/* ── Desktop Sidebar (always visible ≥ md) ── */}
            <aside className="hidden md:flex fixed inset-y-0 left-0 z-40 w-64 flex-col border-r border-white/5 bg-zinc-950/80 backdrop-blur-xl">
                <SidebarContent />
            </aside>

            {/* ── Mobile Drawer ── */}
            <AnimatePresence>
                {isMobileMenuOpen && (
                    <>
                        {/* Overlay */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsMobileMenuOpen(false)}
                            className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm md:hidden"
                        />
                        {/* Drawer */}
                        <motion.aside
                            initial={{ x: -280 }}
                            animate={{ x: 0 }}
                            exit={{ x: -280 }}
                            transition={{ type: "spring", damping: 28, stiffness: 260 }}
                            className="fixed inset-y-0 left-0 z-50 w-72 border-r border-white/10 bg-zinc-950 shadow-2xl md:hidden"
                        >
                            <SidebarContent />
                        </motion.aside>
                    </>
                )}
            </AnimatePresence>
        </>
    );
}
