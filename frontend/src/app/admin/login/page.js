import { redirect } from "next/navigation";
import LoginForm from "@/components/admin/LoginForm";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin Login", robots: { index: false, follow: false } };

export default async function LoginPage() {
  if (await getSession()) redirect("/admin");
  return (
    <div className="min-h-screen bg-ink text-smoke grid place-items-center p-6">
      <div className="w-full max-w-sm flex flex-col items-center">
        <p className="font-logo font-bold text-5xl text-center leading-none tracking-[0.04em]">FA Fabric&apos;s</p>
        <p className="text-[0.6rem] tracking-[0.5em] text-taupe uppercase mb-10 mt-1">Admin Dashboard</p>
        <LoginForm />
      </div>
    </div>
  );
}
