"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { ThemeToggle } from "@/components/theme-toggle";
import { SignInButton } from "@/components/sign-in-button";
import { UserMenu } from "@/components/user-menu";
import { cn } from "@/lib/utils";

const navItems = [
  { label: "Portfolio", href: "/portfolio" },
  { label: "Histórico", href: "/historico" },
  { label: "Ingesta", href: "/ingesta" },
  { label: "Settings", href: "/settings" },
];

export function Navbar() {
  const pathname = usePathname();
  const { data: session, status } = useSession();

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center">
        <div className="mr-8 flex items-center space-x-2">
          <Link href="/" className="flex items-center space-x-2">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-accent to-cyan-accent flex items-center justify-center">
              <span className="text-base-dark font-bold text-lg">I</span>
            </div>
            <span className="font-bold text-xl">Integral</span>
          </Link>
        </div>

        {session && (
          <nav className="flex flex-1 items-center space-x-6 text-sm font-medium">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "transition-colors hover:text-foreground/80",
                  pathname === item.href
                    ? "text-foreground"
                    : "text-foreground/60"
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        )}

        {!session && <div className="flex-1" />}

        <div className="flex items-center space-x-2">
          <ThemeToggle />
          {status === "loading" ? (
            <div className="h-10 w-10" />
          ) : session ? (
            <UserMenu session={session} />
          ) : (
            <SignInButton />
          )}
        </div>
      </div>
    </header>
  );
}
