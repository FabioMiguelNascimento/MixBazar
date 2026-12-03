"use client";

import Link from "next/link";
import { ArrowLeft, ClipboardText } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { CatalogHeader } from "@/components/catalog/catalog-header";
import { listMyOrders, type OrderSummary } from "@/lib/orders-client";

const statusLabels: Record<OrderSummary["status"], string> = {
  REQUESTED: "Recebida",
  IN_SERVICE: "Em atendimento",
  CONFIRMED: "Confirmada",
  PREPARING: "Em preparação",
  COMPLETED: "Concluída",
  CANCELLED: "Cancelada",
};

function formatPrice(value: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value / 100);
}

export default function RequestsPage() {
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    void listMyOrders()
      .then(setOrders)
      .catch(() => setError(true))
      .finally(() => setIsLoading(false));
  }, []);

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
        <div className="mt-10">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-jungle">
            Acompanhamento
          </p>
          <h1 className="mt-2 font-heading text-4xl font-semibold tracking-tight text-gunmetal">
            Minhas solicitações
          </h1>
        </div>
        {isLoading ? (
          <div className="mt-10 space-y-3">
            {[1, 2].map((item) => (
              <div key={item} className="h-24 animate-pulse rounded-card bg-platinum" />
            ))}
          </div>
        ) : error ? (
          <div className="mt-10 rounded-card bg-danger-bg p-8" role="alert">
            Não foi possível carregar suas solicitações.
          </div>
        ) : !orders.length ? (
          <div className="mt-10 rounded-card bg-platinum p-10 text-center">
            <ClipboardText
              size={42}
              className="mx-auto text-jungle"
              weight="duotone"
              aria-hidden="true"
            />
            <h2 className="mt-4 font-heading text-2xl font-semibold tracking-tight text-gunmetal">
              Você ainda não enviou uma solicitação.
            </h2>
            <Link
              href="/catalogo"
              className="mt-6 inline-flex min-h-11 items-center rounded-button bg-jungle px-6 text-sm font-semibold text-platinum hover:bg-primary-hover"
            >
              Explorar catálogo
            </Link>
          </div>
        ) : (
          <div className="mt-10 space-y-3">
            {orders.map((order) => (
              <article key={order.id} className="rounded-card bg-platinum p-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-[0.12em] text-pine/70">
                      Solicitação {order.id.slice(0, 8)}
                    </p>
                    <p className="mt-1 text-sm text-pine">
                      {new Date(order.createdAt).toLocaleDateString("pt-BR")}
                    </p>
                  </div>
                  <span className="rounded-button bg-success-bg px-3 py-1 text-xs font-semibold text-pine">
                    {statusLabels[order.status]}
                  </span>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
                  <span className="text-sm text-pine">Total da solicitação</span>
                  <strong className="font-heading text-lg font-semibold text-gunmetal">
                    {formatPrice(order.total)}
                  </strong>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
