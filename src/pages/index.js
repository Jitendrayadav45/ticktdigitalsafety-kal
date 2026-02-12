import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import Head from "next/head";
import { motion, AnimatePresence } from "framer-motion";
import { FiUser, FiLock, FiArrowRight, FiAlertCircle } from "react-icons/fi";
import { toast } from 'react-toastify';
import Cookies from 'js-cookie';

// --- API Login Logic ---

export default function LoginPage() {
  const router = useRouter();

  const [formData, setFormData] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  // --- Session Check on Mount ---
  useEffect(() => {
    const checkSession = () => {
      try {
        const storedSession = localStorage.getItem("ticketing_session");
        if (storedSession) {
          const session = JSON.parse(storedSession);
          const now = new Date().getTime();
          const thirtyDays = 30 * 24 * 60 * 60 * 1000;

          if (now - session.loginTime < thirtyDays) {
            // Session valid -> redirect to dashboard
            router.replace("/dashboard");
            return;
          } else {
            // Session expired -> clear it
            localStorage.removeItem("ticketing_session");
          }
        }
      } catch (e) {
        // Corrupt data or error -> clear it
        localStorage.removeItem("ticketing_session");
      }
      setIsCheckingSession(false);
    };

    checkSession();
  }, [router]);

  // --- Input Handler ---
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (error) setError(""); // Clear error on typing
  };

  // --- Hardcoded Users (Frontend Auth) ---
  const users = [
    { username: 'jit@digitalsafety.no', password: 'jit@123', role: 'user' },
    { username: 'bha@digitalsafety.no', password: 'bha@123', role: 'user' },
    { username: 'kal@digitalsafety.no', password: 'kal@123', role: 'admin' },
    { username: 'swapnil@digitalsafety.no', password: 'swapnil@123', role: 'admin' },
    { username: 'ole@digitalsafety.no', password: 'ole@123', role: 'user' },
    { username: 'teddy@digitalsafety.no', password: 'teddy@123', role: 'user' },
    { username: 'terje@digitalsafety.no', password: 'terje@123', role: 'user' },
  ];

  // --- Login Handler ---
  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 500));

    try {
      // Direct Frontend Validation
      const user = users.find(
        (u) => u.username === formData.username && u.password === formData.password
      );

      if (user) {
        // Login Success
        const sessionData = {
          user: {
            username: user.username,
            role: user.role,
            // id is not available here, but we set cookie for backend to look it up
          },
          loginTime: new Date().getTime(),
        };

        // 1. Local Storage for UI
        localStorage.setItem("ticketing_session", JSON.stringify(sessionData));

        // 2. Cookie for Backend APIs (Mock Auth)
        // We stores just the username. The backend will look up the full user by username.
        Cookies.set('ticketing_token', `mock_user:${user.username}`, { expires: 30 }); // 30 days

        toast.success(`Welcome back, ${user.username}!`);
        router.push("/dashboard");
      } else {
        // Login Failed
        setError("Invalid credentials");
        toast.error("Invalid credentials");
        setIsLoading(false);
      }
    } catch (err) {
      console.error(err);
      setError("An unexpected error occurred");
      toast.error("An unexpected error occurred");
      setIsLoading(false);
    }
  };

  // Don't render login form until we know user isn't already logged in
  if (isCheckingSession) {
    return null; // Or a simple spinner
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-[#0a0a0a] px-4 selection:bg-blue-500/30">
      <Head>
        <title>Login | Ticketing System</title>
      </Head>

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="w-full max-w-md"
      >
        <div className="relative overflow-hidden rounded-2xl border border-gray-200 bg-white/80 p-8 shadow-xl backdrop-blur-xl dark:border-white/10 dark:bg-zinc-900/80 dark:shadow-2xl">

          {/* Header */}
          <div className="mb-8 text-center">
            <h1 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-white">
              Welcome back
            </h1>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              Sign in to access the ticketing system
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-5">

            {/* Username Input */}
            <div className="space-y-1.5">
              <label
                htmlFor="username"
                className="block text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400"
              >
                Username
              </label>
              <div className="relative group">
                <FiUser className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 transition-colors group-focus-within:text-blue-500" />
                <input
                  id="username"
                  name="username"
                  type="text"
                  required
                  value={formData.username}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-10 py-3 text-sm text-gray-900 outline-none transition-all placeholder:text-gray-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 dark:border-white/10 dark:bg-zinc-800/50 dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-blue-500 dark:focus:bg-zinc-800 dark:focus:ring-blue-500/20"
                  placeholder="Enter your username"
                  autoComplete="username"
                />
              </div>
            </div>

            {/* Password Input */}
            <div className="space-y-1.5">
              <label
                htmlFor="password"
                className="block text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400"
              >
                Password
              </label>
              <div className="relative group">
                <FiLock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 transition-colors group-focus-within:text-blue-500" />
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-10 py-3 text-sm text-gray-900 outline-none transition-all placeholder:text-gray-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 dark:border-white/10 dark:bg-zinc-800/50 dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-blue-500 dark:focus:bg-zinc-800 dark:focus:ring-blue-500/20"
                  placeholder="Enter your password"
                  autoComplete="current-password"
                />
              </div>
            </div>

            {/* Error Message */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, height: 0, marginTop: 0 }}
                  animate={{ opacity: 1, height: "auto", marginTop: 8 }}
                  exit={{ opacity: 0, height: 0, marginTop: 0 }}
                  className="flex items-center gap-2 overflow-hidden rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400"
                >
                  <FiAlertCircle className="shrink-0" />
                  <p>{error}</p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="group relative flex w-full items-center justify-center gap-2 rounded-xl bg-gray-900 px-4 py-3 text-sm font-semibold text-white transition-all hover:bg-gray-800 focus:ring-4 focus:ring-gray-900/20 disabled:cursor-not-allowed disabled:opacity-70 dark:bg-white dark:text-black dark:hover:bg-gray-100 dark:focus:ring-white/20"
            >
              {isLoading ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
              ) : (
                <>
                  Sign in
                  <FiArrowRight className="transition-transform group-hover:translate-x-1" />
                </>
              )}
            </button>
          </form>

        </div>

        {/* Footer Text */}
        <p className="mt-8 text-center text-xs text-gray-400 dark:text-gray-600">
          Internal System • Frontend Only Prototype
        </p>
      </motion.div>
    </div>
  );
}
