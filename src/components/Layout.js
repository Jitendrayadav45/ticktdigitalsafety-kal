import Sidebar from "./Sidebar";
import Head from "next/head";

export default function Layout({ children, title = "Ticketing System" }) {
    return (
        <div className="flex min-h-screen bg-black text-white selection:bg-blue-500/30">
            <Head>
                <title>{title}</title>
            </Head>

            <Sidebar />

            <main className="flex-1 transition-all md:ml-64">
                <div className="container mx-auto max-w-7xl px-4 pb-6 pt-20 sm:px-6 md:p-8 lg:p-12">
                    {children}
                </div>
            </main>
        </div>
    );
}
