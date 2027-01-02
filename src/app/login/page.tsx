import Link from "next/link";
import { signIn, signUp } from "./actions";

type Props = { searchParams: Promise<{ error?: string; message?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  const params = await searchParams;
  const messages: Record<string, string> = {
    "invalid-input": "Enter a valid email and a password of at least 8 characters.",
    "sign-in-failed": "We couldn't sign you in. Check your details and try again.",
    "sign-up-failed": "We couldn't create your account. Try again or contact support.",
  };

  return (
    <main className="min-h-screen px-6 py-12">
      <div className="mx-auto max-w-md">
        <Link href="/" className="font-bold text-[#3157d5]">← Alumnx Navigator</Link>
        <section className="mt-10 rounded-3xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/50">
          <p className="text-xs font-bold tracking-[.16em] text-[#3157d5]">YOUR CAREER, IN CONTEXT</p>
          <h1 className="mt-3 text-3xl font-extrabold">Welcome to Navigator</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">Sign in or create an account to access your private career workspace.</p>
          {params.error && <p role="alert" className="mt-5 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{messages[params.error] ?? "Something went wrong."}</p>}
          {params.message === "check-email" && <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">Account request received. Check your email to confirm your address before signing in.</p>}
          <form className="mt-7 space-y-4">
            <label className="block text-sm font-semibold">Email address<input name="email" type="email" autoComplete="email" required maxLength={254} className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#3157d5] focus:ring-2 focus:ring-blue-100" /></label>
            <label className="block text-sm font-semibold">Password<input name="password" type="password" autoComplete="current-password" required minLength={8} maxLength={128} className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#3157d5] focus:ring-2 focus:ring-blue-100" /></label>
            <button formAction={signIn} className="w-full rounded-xl bg-[#3157d5] px-5 py-3.5 font-bold text-white transition hover:bg-[#2447bd]">Sign in</button>
            <button formAction={signUp} className="w-full rounded-xl border border-slate-300 bg-white px-5 py-3.5 font-bold text-slate-700 transition hover:bg-slate-50">Create account</button>
          </form>
          <p className="mt-6 text-xs leading-5 text-slate-500">Use a unique password. Email confirmation may be required by the project’s Auth settings.</p>
        </section>
      </div>
    </main>
  );
}
