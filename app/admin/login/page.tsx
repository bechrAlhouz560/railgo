import { login } from "../actions";

export const metadata = { title: "Operations login" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <div className="mx-auto max-w-sm">
      <h1 className="mb-4 text-3xl font-extrabold">Operations login</h1>
      <form action={login} className="panel space-y-4 p-5">
        {error && <p role="alert" className="rounded bg-red-50 p-3 text-sm font-semibold text-bad">Wrong password.</p>}
        <label className="block">
          <span className="mb-1 block text-sm font-semibold">Password</span>
          <input type="password" name="password" className="field" required autoFocus />
        </label>
        <button className="btn btn-primary w-full">Sign in</button>
        <p className="text-xs text-slate-600">Set ADMIN_PASSWORD in .env.local. The default is admin.</p>
      </form>
    </div>
  );
}
