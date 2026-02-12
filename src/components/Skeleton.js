import { motion } from "framer-motion";

export const Skeleton = ({ className }) => (
    <motion.div
        animate={{
            opacity: [0.5, 1, 0.5],
        }}
        transition={{
            duration: 1.5,
            repeat: Infinity,
            ease: "easeInOut",
        }}
        className={`rounded-xl bg-white/5 ${className}`}
    />
);

export const KPICardSkeleton = () => (
    <div className="rounded-2xl border border-white/5 bg-zinc-900/50 p-6 backdrop-blur-md">
        <div className="flex items-start justify-between gap-3">
            <div className="space-y-3">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-8 w-12" />
            </div>
            <Skeleton className="h-12 w-12 rounded-xl" />
        </div>
    </div>
);

export const ChartSkeleton = () => (
    <div className="rounded-2xl border border-white/5 bg-zinc-900/50 p-6 backdrop-blur-md">
        <div className="mb-6 flex items-center justify-between">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-3 w-16" />
        </div>
        <div className="flex h-64 items-end gap-4 px-2">
            {[...Array(6)].map((_, i) => (
                <Skeleton
                    key={i}
                    className="flex-1"
                    style={{ height: `${Math.random() * 60 + 20}%` }}
                />
            ))}
        </div>
    </div>
);

export const TableSkeleton = () => (
    <div className="overflow-hidden rounded-2xl border border-white/5 bg-zinc-900/50 backdrop-blur-md">
        <div className="flex items-center justify-between p-6">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-4 w-20" />
        </div>
        <div className="space-y-px bg-white/5">
            {[...Array(5)].map((_, i) => (
                <div key={i} className="flex gap-4 bg-zinc-900/50 p-6">
                    <Skeleton className="h-4 w-16" />
                    <Skeleton className="h-4 flex-1" />
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-6 w-20 rounded-full" />
                    <Skeleton className="h-4 w-24" />
                </div>
            ))}
        </div>
    </div>
);

export const TeamSkeleton = () => (
    <div className="rounded-2xl border border-white/5 bg-zinc-900/50 p-6 backdrop-blur-md">
        <div className="mb-6 flex items-center justify-between">
            <Skeleton className="h-6 w-28" />
            <Skeleton className="h-5 w-12 rounded-full" />
        </div>
        <div className="space-y-4">
            {[...Array(4)].map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="space-y-2 flex-1">
                        <Skeleton className="h-3 w-24" />
                        <Skeleton className="h-2 w-16" />
                    </div>
                </div>
            ))}
        </div>
    </div>
);

export const TicketCardSkeleton = () => (
    <div className="rounded-2xl border border-white/5 bg-zinc-900/30 p-5 backdrop-blur-md">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 items-start gap-4">
                <Skeleton className="hidden sm:block h-12 w-12 rounded-2xl" />
                <div className="min-w-0 flex-1 space-y-3">
                    <div className="flex items-center gap-3">
                        <Skeleton className="h-3 w-16" />
                        <div className="flex sm:hidden gap-2">
                            <Skeleton className="h-5 w-12 rounded" />
                            <Skeleton className="h-5 w-16 rounded-full" />
                        </div>
                    </div>
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                    <div className="flex gap-4 pt-2">
                        <Skeleton className="h-5 w-24 rounded-lg" />
                        <Skeleton className="h-5 w-24 rounded-lg" />
                    </div>
                </div>
            </div>
            <div className="hidden sm:flex flex-col items-end gap-3">
                <div className="flex gap-2">
                    <Skeleton className="h-5 w-12 rounded" />
                    <Skeleton className="h-5 w-20 rounded-full" />
                </div>
                <Skeleton className="h-3 w-24" />
            </div>
        </div>
    </div>
);
