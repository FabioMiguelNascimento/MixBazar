"use client";

import Link from "next/link";
import { Basket, UserCircle } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { CART_UPDATED_EVENT, getCart } from "@/lib/cart-client";

export function CatalogHeader() {
  const [itemCount, setItemCount] = useState(0);
  const [wasUpdated, setWasUpdated] = useState(false);

  useEffect(() => {
    let active = true;
    void getCart()
      .then((cart) => {
        if (active) setItemCount(cart.items.reduce((total, item) => total + item.quantity, 0));
      })
      .catch(() => undefined);

    function handleCartUpdated() {
      void getCart()
        .then((cart) => {
          if (active) {
            setItemCount(cart.items.reduce((total, item) => total + item.quantity, 0));
            setWasUpdated(true);
            window.setTimeout(() => setWasUpdated(false), 900);
          }
        })
        .catch(() => undefined);
    }

    window.addEventListener(CART_UPDATED_EVENT, handleCartUpdated);
    return () => {
      active = false;
      window.removeEventListener(CART_UPDATED_EVENT, handleCartUpdated);
    };
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-border/80 bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-6 px-6">
        <Link href="/catalogo" className="shrink-0" aria-label="Mix Bazar — catálogo">
          <img src="/LogoMix.svg" alt="Mix Bazar" className="h-10 w-auto" />
        </Link>
        <nav className="hidden items-center gap-6 md:flex" aria-label="Navegação principal">
          <Link href="/catalogo" className="text-sm font-medium text-jungle">
            Catálogo
          </Link>
          <Link
            href="/login"
            className="text-sm font-medium text-pine transition hover:text-jungle"
          >
            Minhas solicitações
          </Link>
        </nav>
        <div className="flex items-center gap-2">
          <Link
            href="/login"
            className="inline-flex size-10 items-center justify-center rounded-button text-pine transition hover:bg-muted hover:text-jungle"
            aria-label="Entrar na conta"
          >
            <UserCircle size={21} aria-hidden="true" />
          </Link>
          <Link
            href="/cesta"
            className="relative inline-flex size-10 items-center justify-center rounded-button text-pine transition hover:bg-muted hover:text-jungle"
            aria-label={itemCount ? `Ver sua cesta, ${itemCount} item(ns)` : "Ver sua cesta"}
          >
            <Basket size={20} aria-hidden="true" />
            {itemCount ? (
              <span
                key={`${itemCount}-${wasUpdated}`}
                className={`absolute right-0.5 top-0.5 inline-flex min-w-4 items-center justify-center rounded-button bg-lime px-1 text-[10px] font-bold leading-4 text-gunmetal ${wasUpdated ? "animate-in zoom-in-75 duration-200" : ""}`}
                aria-label={`${itemCount} item(ns) na cesta`}
              >
                {itemCount > 99 ? "99+" : itemCount}
              </span>
            ) : null}
          </Link>
        </div>
      </div>
    </header>
  );
}
