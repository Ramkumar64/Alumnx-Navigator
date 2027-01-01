import Link from "next/link";
export default function NotFound() {
 return <main className="grid min-h-screen place-items-center px-6"><div className="max-w-md text-center"><p className="text-sm font-bold tracking-widest text-blue-700">404 · NOT FOUND</p><h1 className="mt-4 text-4xl font-extrabold">This path is not on the map.</h1><p className="mt-4 text-slate-600">The page may have moved or the address may be incorrect.</p><Link className="mt-8 inline-flex rounded-full bg-blue-700 px-6 py-3 font-semibold text-white" href="/">Return to Navigator</Link></div></main>;
}
