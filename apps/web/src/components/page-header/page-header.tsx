"use client";

import Link from "next/link";
import { ChartLine, SignOut, UserCircle } from "@phosphor-icons/react";
import { useQueryState } from "nuqs";
import { useEffect, useRef, useState } from "react";
import { getSession, signOut } from "@/lib/auth-client";

type SessionUser = {
  name?: string | null;
  email?: string | null;
};

export default function PageHeader() {
  const [tab, setTab] = useQueryState("tab", { defaultValue: "overview" });
  const [user, setUser] = useState<SessionUser | null>(null);
  const hasSignedOut = useRef(false);

  useEffect(() => {
    let active = true;
    void getSession()
      .then((payload) => {
        const candidate = payload.data?.user ?? payload.user;
        if (
          active &&
          !hasSignedOut.current &&
          typeof candidate === "object" &&
          candidate !== null
        ) {
          setUser(candidate as SessionUser);
        }
      })
      .catch(() => {
        if (active) setUser(null);
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleSignOut() {
    hasSignedOut.current = true;
    await signOut().catch(() => undefined);
    setUser(null);
  }

  return (
    <header className="flex items-center justify-between border-b px-4 py-3">
      <div className="flex items-center gap-2.5">
        <ChartLine size={22} weight="duotone" aria-hidden />
        <div>
          <h1 className="text-lg font-semibold">TCC Dashboard</h1>
          <p className="text-muted-foreground text-sm">
            Turborepo · Next.js + NestJS · aba via nuqs: {tab}
          </p>
        </div>
      </div>
      <nav className="flex items-center gap-2">
        {(["overview", "orders", "discounts"] as const).map((t) => (
          <button
            key={t}
            onClick={() => void setTab(t)}
            className={`rounded-md px-3 py-1.5 text-sm capitalize ${
              tab === t ? "bg-primary text-primary-foreground" : "hover:bg-muted"
            }`}
          >
            {t}
          </button>
        ))}
        <Link href="/catalogo" className="rounded-md border px-3 py-1.5 text-sm hover:bg-muted">
          UI
        </Link>
        {user ? (
          <>
            <span className="inline-flex items-center gap-1.5 text-sm text-pine">
              <UserCircle size={18} aria-hidden="true" />
              {user.name ?? user.email}
            </span>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex items-center gap-1.5 rounded-button border border-border px-3 py-1.5 text-sm text-gunmetal transition hover:bg-muted"
            >
              <SignOut size={16} aria-hidden="true" />
              Sair
            </button>
          </>
        ) : (
          <Link
            href="/login"
            className="rounded-button bg-jungle px-3 py-1.5 text-sm text-platinum transition hover:bg-primary-hover"
          >
            Entrar
          </Link>
        )}
      </nav>
    </header>
  );
}
