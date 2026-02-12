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

    // Close mobile menu on route change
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

        // Aggressive Cookie Clearing
        Cookies.remove('ticketing_token');
        Cookies.remove('ticketing_token', { path: '/' });
        Cookies.set('ticketing_token', '', { expires: -1, path: '/' }); // Force overwrite with expired

        toast.info("Logged out successfully");
        router.push("/");
    };

    const NavLink = ({ item }) => {
        const isActive = router.pathname === item.href;
        const Icon = item.icon;

        return (
            <Link
                href={item.href}
                className={`group flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200 ${isActive
                    ? "bg-white/10 text-white shadow-lg backdrop-blur-sm"
                    : "text-gray-400 hover:bg-white/5 hover:text-white"
                    }`}
            >
                <Icon
                    className={`h-5 w-5 transition-colors ${isActive ? "text-blue-400" : "text-gray-500 group-hover:text-gray-300"
                        }`}
                />
                {item.name}
            </Link>
        );
    };

    return (
        <>
            {/* Mobile Menu Button */}
            <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="fixed left-4 top-4 z-50 rounded-lg bg-zinc-900/80 p-2 text-white backdrop-blur-md md:hidden"
            >
                {isMobileMenuOpen ? <FiX size={24} /> : <FiMenu size={24} />}
            </button>

            {/* Sidebar Container */}
            <AnimatePresence>
                {(isMobileMenuOpen || (typeof window !== "undefined" && window.innerWidth >= 768)) && (
                    <motion.aside
                        initial={{ x: -300, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        exit={{ x: -300, opacity: 0 }}
                        transition={{ type: "spring", damping: 25, stiffness: 200 }}
                        className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-white/10 bg-black/50 backdrop-blur-xl md:translate-x-0 ${isMobileMenuOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
                            }`}
                    >
                        <div className="flex h-full flex-col justify-between p-6">
                            {/* Logo / Header */}
                            <div>
                                <div className="flex items-center justify-between mb-6 px-1">
                                    <div className="flex items-center gap-2">
                                        <div className="h-8 w-8 rounded-lg bg-blue-500/20 p-2 shrink-0">
                                            <div className="h-full w-full rounded-full bg-blue-500" />
                                        </div>
                                        <span className="text-lg font-bold tracking-tight text-white">
                                            TicketMaster
                                        </span>
                                    </div>
                                    {/* Mobile Close Button inside drawer */}
                                    <button
                                        onClick={() => setIsMobileMenuOpen(false)}
                                        className="md:hidden p-2 text-gray-400 hover:text-white"
                                    >
                                        <FiX size={20} />
                                    </button>
                                </div>

                                {/* Navigation */}
                                <nav className="space-y-1">
                                    {NAV_ITEMS.filter(item => !item.roles || (userRole && item.roles.includes(userRole))).map((item) => (
                                        <NavLink key={item.href} item={item} />
                                    ))}
                                </nav>
                            </div>

                            {/* User Profile / Logout */}
                            <div className="border-t border-white/10 pt-6">
                                <button
                                    onClick={handleLogout}
                                    className="group flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-gray-400 transition-all hover:bg-red-500/10 hover:text-red-400"
                                >
                                    <FiLogOut className="h-5 w-5 transition-colors group-hover:text-red-400" />
                                    Sign Out
                                </button>
                            </div>
                        </div>
                    </motion.aside>
                )}
            </AnimatePresence>

            {/* Overlay for mobile */}
            {isMobileMenuOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm md:hidden"
                />
            )}
        </>
    );
}
