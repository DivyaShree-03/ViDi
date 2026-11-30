import Link from "next/link";

export type ActiveRoleTab = "ravi" | "meena" | "arjun" | "owner";

const TABS: Array<{ key: ActiveRoleTab; label: string; href: string }> = [
  { key: "ravi", label: "Ravi", href: "/worker/ravi" },
  { key: "meena", label: "Meena", href: "/worker/meena" },
  { key: "arjun", label: "Arjun", href: "/worker/arjun" },
  { key: "owner", label: "Owner", href: "/owner" },
];

export default function RoleNav({ active }: { active: ActiveRoleTab }) {
  return (
    <nav
      aria-label="Demo session views"
      className="grid grid-cols-4 gap-1.5 rounded-2xl border border-[#D9D6CF] bg-[#F2F0EC] p-1.5"
    >
      {TABS.map((tab) => {
        const isActive = tab.key === active;
        return (
          <Link
            key={tab.key}
            href={tab.href}
            className={`flex min-h-10 items-center justify-center rounded-xl px-2 py-1.5 text-center text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4F46E5] ${
              isActive
                ? "bg-white text-[#24262B] shadow-sm ring-1 ring-[#D9D6CF]"
                : "text-[#555B65] hover:bg-white/70 hover:text-[#24262B]"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
