"use client";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export default function LogoutButton() {
  const router = useRouter();
  return (
    <button onClick={async () => { await fetch("/api/admin/logout", { method: "POST" }); router.replace("/admin/login"); router.refresh(); }}
      className="flex items-center gap-3 px-3 py-2.5 hover:bg-bordeaux whitespace-nowrap text-left"><LogOut size={16} />Log out</button>
  );
}
