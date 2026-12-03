"use client";

import Link from "next/link";
import { ArrowLeft, Basket, Minus, Plus, Trash } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { CatalogHeader } from "@/components/catalog/catalog-header";
import { getCart, removeCartItem, type CartView, updateCartItem } from "@/lib/cart-client";

function formatPrice(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value / 100);
}

export default function BasketPage() {
  const [cart, setCart] = useState<CartView | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    void getCart()
      .then(setCart)
      .catch(() => setError(true))
      .finally(() => setIsLoading(false));
  }, []);

  async function changeQuantity(itemId: string, quantity: number) {
    if (!cart) return;
    try {
      await updateCartItem(cart.id, itemId, quantity);
      setCart(await getCart());
    } catch {
      setError(true);
    }
  }

  async function removeItem(itemId: string) {
    if (!cart) return;
    try {
      await removeCartItem(cart.id, itemId);
      setCart(await getCart());
    } catch {
      setError(true);
    }
  }

  return (
    <main className="min-h-svh bg-background">
      <CatalogHeader />
      <section className="mx-auto max-w-5xl px-6 py-10 md:py-16">
        <Link
          href="/catalogo"
          className="inline-flex items-center gap-2 text-sm text-jungle hover:text-pine"
        >
          <ArrowLeft size={17} aria-hidden="true" />
          Voltar ao catálogo
        </Link>
        <div className="mt-10 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-jungle">
              Sua seleção
            </p>
            <h1 className="mt-2 font-heading text-4xl font-semibold tracking-tight text-gunmetal">
              Revise sua cesta
            </h1>
          </div>
          {cart && cart.items.length ? (
            <p className="text-sm text-pine">{cart.items.length} item(ns)</p>
          ) : null}
        </div>

        {isLoading ? (
          <div className="mt-10 space-y-3" aria-label="Carregando sua cesta">
            {[1, 2].map((item) => (
              <div key={item} className="h-28 animate-pulse rounded-card bg-platinum" />
            ))}
          </div>
        ) : error ? (
          <div className="mt-10 rounded-card bg-danger-bg p-8" role="alert">
            <h2 className="font-heading text-xl font-semibold text-gunmetal">
              Não foi possível carregar sua cesta.
            </h2>
            <p className="mt-2 text-sm text-pine">Tente novamente em alguns instantes.</p>
          </div>
        ) : !cart?.items.length ? (
          <div className="mt-10 rounded-card bg-platinum p-10 text-center">
            <Basket size={42} className="mx-auto text-jungle" weight="duotone" aria-hidden="true" />
            <h2 className="mt-4 font-heading text-2xl font-semibold tracking-tight text-gunmetal">
              Sua cesta está vazia.
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-pine">
              Encontre produtos no catálogo e reúna tudo em um só pedido.
            </p>
            <Link
              href="/catalogo"
              className="mt-6 inline-flex min-h-11 items-center rounded-button bg-jungle px-6 text-sm font-semibold text-platinum transition hover:bg-primary-hover"
            >
              Explorar catálogo
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_20rem]">
            <div className="space-y-3">
              {cart.items.map((item) => {
                const title = item.product?.name ?? item.basket?.name ?? "Item indisponível";
                const detail = item.product?.category.name ?? "Cesta personalizada";
                return (
                  <article
                    key={item.id}
                    className={`rounded-card p-5 ${item.unavailable ? "border border-danger-border bg-danger-bg" : "bg-platinum"}`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-medium uppercase tracking-[0.12em] text-pine/70">
                          {detail}
                        </p>
                        <h2 className="mt-1 font-heading text-lg font-semibold tracking-tight text-gunmetal">
                          {title}
                        </h2>
                        <p
                          className={`mt-1 text-sm ${item.unavailable ? "text-danger-text" : "text-pine"}`}
                        >
                          {item.unavailable
                            ? "Este item não está mais disponível."
                            : item.product || item.basket
                              ? formatPrice(item.unitPrice)
                              : "Item indisponível"}
                        </p>
                      </div>
                      <p className="font-heading text-lg font-semibold text-gunmetal">
                        {formatPrice(item.subtotal)}
                      </p>
                    </div>
                    <div className="mt-5 flex items-center justify-between gap-4">
                      <div className="inline-flex items-center rounded-button border border-border bg-background">
                        <button
                          type="button"
                          className="inline-flex size-9 items-center justify-center rounded-button text-pine hover:bg-muted hover:text-jungle disabled:opacity-40"
                          onClick={() => void changeQuantity(item.id, item.quantity - 1)}
                          disabled={item.quantity <= 1}
                          aria-label={`Diminuir quantidade de ${title}`}
                        >
                          <Minus size={15} aria-hidden="true" />
                        </button>
                        <span className="min-w-8 text-center text-sm font-semibold text-gunmetal">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          className="inline-flex size-9 items-center justify-center rounded-button text-pine hover:bg-muted hover:text-jungle disabled:opacity-40"
                          onClick={() => void changeQuantity(item.id, item.quantity + 1)}
                          disabled={item.quantity >= 99}
                          aria-label={`Aumentar quantidade de ${title}`}
                        >
                          <Plus size={15} aria-hidden="true" />
                        </button>
                      </div>
                      <button
                        type="button"
                        className="inline-flex items-center gap-2 text-sm text-pine transition hover:text-danger-text"
                        onClick={() => void removeItem(item.id)}
                      >
                        <Trash size={17} aria-hidden="true" />
                        Remover
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
            <aside className="h-fit rounded-card bg-gunmetal p-6 text-platinum">
              <h2 className="font-heading text-xl font-semibold tracking-tight">Resumo</h2>
              <div className="mt-6 flex items-center justify-between border-t border-white/15 pt-4">
                <span className="text-sm text-platinum/75">Total da seleção</span>
                <strong className="font-heading text-2xl font-semibold text-white">
                  {formatPrice(cart.subtotal)}
                </strong>
              </div>
              <Link
                href="/cesta/revisao"
                className="mt-6 inline-flex min-h-11 w-full items-center justify-center rounded-button bg-lime px-5 text-sm font-semibold text-gunmetal transition hover:bg-secondary-hover"
              >
                Revisar solicitação
              </Link>
            </aside>
          </div>
        )}
      </section>
    </main>
  );
}
