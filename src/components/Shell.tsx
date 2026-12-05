import Link from "next/link";
import { Banner } from "@/components/Banner";

const links = [
  { href: "/shop", label: "Shop" },
  { href: "/cover", label: "Cover" },
  { href: "/claims/new", label: "Claim" },
  { href: "/book", label: "Book" },
  { href: "/guide", label: "Guide" },
  { href: "/connect", label: "Connect" },
];

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto min-h-screen w-full max-w-[1180px] px-5 pb-20 pt-6 md:px-8">
      <header className="mb-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link href="/" className="show-stay flex items-baseline gap-3">
            <span className="text-sm tracking-[0.22em]">ACKO</span>
            <span className="text-white/30">/</span>
            <span className="text-sm text-white/80">InsurAI</span>
          </Link>
          <nav className="show-exit flex flex-wrap items-center gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-full px-3 py-2 text-sm text-[#9a98a8] hover:text-white"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="mt-4">
          <Banner />
        </div>
      </header>
      {children}
    </div>
  );
}
