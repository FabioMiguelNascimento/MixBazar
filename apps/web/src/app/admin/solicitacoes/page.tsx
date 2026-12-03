"use client";

import { Check, Funnel, X } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { listAdminOrders, type OrderSummary, updateOrderStatus } from "@/lib/orders-client";

const statuses: Array<{ value: OrderSummary["status"]; label: string }> = [
  { value: "REQUESTED", label: "Recebidas" },
  { value: "IN_SERVICE", label: "Em atendimento" },
  { value: "CONFIRMED", label: "Confirmadas" },
  { value: "PREPARING", label: "Em preparação" },
  { value: "COMPLETED", label: "Concluídas" },
  { value: "CANCELLED", label: "Canceladas" },
];

function formatPrice(value: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value / 100);
}

export default function AdminRequestsPage() {
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [status, setStatus] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  async function load() {
    setIsLoading(true);
    setError(false);
    try {
      setOrders(await listAdminOrders({ status }));
    } catch {
      setError(true);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    listAdminOrders({ status })
      .then((data) => {
        if (active) setOrders(data);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [status]);

  async function advance(order: OrderSummary) {
    const next: Partial<Record<OrderSummary["status"], OrderSummary["status"]>> = {
      REQUESTED: "IN_SERVICE",
      IN_SERVICE: "CONFIRMED",
      CONFIRMED: "PREPARING",
      PREPARING: "COMPLETED",
    };
    const nextStatus = next[order.status];
    if (!nextStatus) return;
    try {
      await updateOrderStatus(order.id, nextStatus);
      await load();
    } catch {
      setError(true);
    }
  }

  return (
    <main className="min-h-svh bg-background">
      <section className="mx-auto max-w-6xl px-6 py-10 md:py-16">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-jungle">
              Atendimento
            </p>
            <h1 className="mt-2 font-heading text-4xl font-semibold tracking-tight text-gunmetal">
              Solicitações
            </h1>
          </div>
          <label className="inline-flex items-center gap-2 rounded-input border border-border bg-background px-3">
            <Funnel size={17} className="text-pine" aria-hidden="true" />
            <span className="sr-only">Filtrar por status</span>
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="h-10 bg-transparent text-sm text-gunmetal outline-none"
            >
              <option value="">Todos os status</option>
              {statuses.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        {error ? (
          <div className="mt-8 rounded-card bg-danger-bg p-5" role="alert">
            Não foi possível carregar as solicitações.
          </div>
        ) : null}
        {isLoading ? (
          <div className="mt-8 h-48 animate-pulse rounded-card bg-platinum" />
        ) : !orders.length ? (
          <div className="mt-8 rounded-card bg-platinum p-10 text-center text-sm text-pine">
            Nenhuma solicitação encontrada.
          </div>
        ) : (
          <div className="mt-8 overflow-hidden rounded-card border border-border bg-background">
            {orders.map((order) => (
              <article
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-4 border-b border-border p-5 last:border-b-0"
              >
                <div>
                  <p className="text-xs font-medium uppercase tracking-[0.12em] text-pine/70">
                    {order.id.slice(0, 8)}
                  </p>
                  <h2 className="mt-1 font-heading font-semibold text-gunmetal">
                    {order.customerName}
                  </h2>
                  <p className="mt-1 text-sm text-pine">
                    {order.customerEmail} · {formatPrice(order.total)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="rounded-button bg-success-bg px-3 py-1 text-xs font-semibold text-pine">
                    {statuses.find((item) => item.value === order.status)?.label}
                  </span>
                  {order.status === "REQUESTED" ||
                  order.status === "IN_SERVICE" ||
                  order.status === "CONFIRMED" ||
                  order.status === "PREPARING" ? (
                    <button
                      type="button"
                      onClick={() => void advance(order)}
                      className="inline-flex items-center gap-2 rounded-button bg-jungle px-4 py-2 text-xs font-semibold text-platinum hover:bg-primary-hover"
                    >
                      <Check size={15} aria-hidden="true" /> Avançar
                    </button>
                  ) : null}
                  {order.status !== "COMPLETED" && order.status !== "CANCELLED" ? (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await updateOrderStatus(order.id, "CANCELLED");
                          await load();
                        } catch {
                          setError(true);
                        }
                      }}
                      className="inline-flex size-9 items-center justify-center rounded-button text-pine hover:bg-danger-bg hover:text-danger-text"
                      aria-label="Cancelar solicitação"
                    >
                      <X size={17} aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
