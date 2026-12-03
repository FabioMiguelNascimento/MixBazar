"use client";

import Link from "next/link";
import { ArrowLeft, ClipboardText } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { CatalogHeader } from "@/components/catalog/catalog-header";
import { getCart, type CartView } from "@/lib/cart-client";
import { getSession } from "@/lib/auth-client";
import { createOrder, getWhatsAppHandoff } from "@/lib/orders-client";

function formatPrice(value: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value / 100);
}

export default function BasketReviewPage() {
  const [cart, setCart] = useState<CartView | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(false);

  useEffect(() => {
    void getCart()
      .then(setCart)
      .catch(() => setError(true))
      .finally(() => setIsLoading(false));
    void getSession()
      .then(() => setIsAuthenticated(true))
      .catch(() => setIsAuthenticated(false));
  }, []);

  async function submitRequest() {
    if (!cart || isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(false);
    try {
      const order = await createOrder(cart.id);
      const handoff = await getWhatsAppHandoff(order.id);
      window.location.assign(handoff.whatsappUrl);
    } catch {
      setSubmitError(true);
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-svh bg-background">
      <CatalogHeader />
      <section className="mx-auto max-w-3xl px-6 py-10 md:py-16">
        <Link
          href="/cesta"
          className="inline-flex items-center gap-2 text-sm text-jungle hover:text-pine"
        >
          <ArrowLeft size={17} aria-hidden="true" />
          Voltar à cesta
        </Link>
        <div className="mt-10">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-jungle">Revisão</p>
          <h1 className="mt-2 font-heading text-4xl font-semibold tracking-tight text-gunmetal">
            Confira sua solicitação
          </h1>
          <p className="mt-3 leading-7 text-pine">
            Revise os itens e os valores antes de enviar sua solicitação para atendimento.
          </p>
        </div>
        {isLoading ? (
          <div className="mt-10 h-48 animate-pulse rounded-card bg-platinum" />
        ) : error ? (
          <div className="mt-10 rounded-card bg-danger-bg p-8" role="alert">
            Não foi possível carregar a revisão agora.
          </div>
        ) : !cart?.items.length ? (
          <div className="mt-10 rounded-card bg-platinum p-8 text-center">
            <p className="text-sm text-pine">
              Adicione itens à sua cesta para revisar uma solicitação.
            </p>
            <Link
              href="/catalogo"
              className="mt-5 inline-flex text-sm font-semibold text-jungle hover:text-pine"
            >
              Explorar catálogo
            </Link>
          </div>
        ) : (
          <div className="mt-10 space-y-6">
            {cart.items.some((item) => item.unavailable) ? (
              <div
                className="rounded-card border border-danger-border bg-danger-bg p-5"
                role="alert"
              >
                <p className="font-semibold text-gunmetal">Há itens que precisam de atenção.</p>
                <p className="mt-1 text-sm leading-6 text-pine">
                  Remova os itens indisponíveis da cesta antes de continuar.
                </p>
                <Link
                  href="/cesta"
                  className="mt-3 inline-flex text-sm font-semibold text-jungle hover:text-pine"
                >
                  Voltar à cesta
                </Link>
              </div>
            ) : null}
            <div className="rounded-card bg-platinum p-6">
              <div className="flex items-center gap-3">
                <ClipboardText size={24} className="text-jungle" aria-hidden="true" />
                <h2 className="font-heading text-xl font-semibold tracking-tight text-gunmetal">
                  Itens selecionados
                </h2>
              </div>
              <div className="mt-6 divide-y divide-border">
                {cart.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
                  >
                    <div>
                      <p className="font-semibold text-gunmetal">
                        {item.product?.name ?? item.basket?.name ?? "Item indisponível"}
                      </p>
                      <p className="mt-1 text-sm text-pine">Quantidade: {item.quantity}</p>
                    </div>
                    <p
                      className={`font-heading font-semibold ${item.unavailable ? "text-danger-text" : "text-gunmetal"}`}
                    >
                      {item.unavailable ? "Indisponível" : formatPrice(item.subtotal)}
                    </p>
                  </div>
                ))}
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-border pt-5">
                <span className="font-semibold text-gunmetal">Total</span>
                <strong className="font-heading text-2xl font-semibold text-gunmetal">
                  {formatPrice(cart.subtotal)}
                </strong>
              </div>
            </div>
            <div className="rounded-card border border-border bg-background p-6">
              <h2 className="font-heading text-xl font-semibold tracking-tight text-gunmetal">
                Próximo passo
              </h2>
              <p className="mt-2 text-sm leading-6 text-pine">
                A solicitação será enviada somente depois que sua conta estiver identificada e os
                dados forem confirmados.
              </p>
              {submitError ? (
                <p className="mt-4 text-sm text-danger-text" role="alert">
                  Não foi possível enviar sua solicitação agora. Tente novamente.
                </p>
              ) : null}
              {!cart.items.some((item) => item.unavailable) && isAuthenticated === true ? (
                <button
                  type="button"
                  onClick={() => void submitRequest()}
                  disabled={isSubmitting}
                  className="mt-5 inline-flex min-h-11 items-center rounded-button bg-jungle px-6 text-sm font-semibold text-platinum transition hover:bg-primary-hover disabled:cursor-wait disabled:opacity-60"
                >
                  {isSubmitting ? "Enviando…" : "Enviar solicitação pelo WhatsApp"}
                </button>
              ) : null}
              {!cart.items.some((item) => item.unavailable) && isAuthenticated === false ? (
                <Link
                  href="/login?next=/cesta/revisao"
                  className="mt-5 inline-flex min-h-11 items-center rounded-button bg-jungle px-6 text-sm font-semibold text-platinum transition hover:bg-primary-hover"
                >
                  Entrar para continuar
                </Link>
              ) : null}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
