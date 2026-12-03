import Link from "next/link";
import { ImageSquare, Plus } from "@phosphor-icons/react";
import type { CatalogProduct } from "@repo/types";

function formatPrice(value: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value / 100);
}

export function ProductCard({ product }: { product: CatalogProduct }) {
  const image = product.images.find((item) => item.isPrimary) ?? product.images[0];

  return (
    <article className="group min-w-0">
      <Link href={`/catalogo/${product.slug}`} className="block">
        <div className="relative aspect-[4/4.5] overflow-hidden rounded-card bg-platinum">
          {image ? (
            <img
              src={image.url}
              alt={image.alt ?? product.name}
              className="size-full object-cover transition duration-700 ease-out group-hover:scale-105"
            />
          ) : (
            <div className="flex size-full items-center justify-center text-pine/50">
              <ImageSquare size={48} weight="duotone" aria-hidden="true" />
            </div>
          )}
          <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-gunmetal/35 to-transparent" />
          <span className="absolute bottom-3 right-3 inline-flex size-9 items-center justify-center rounded-button bg-jungle text-platinum opacity-0 transition group-hover:opacity-100 focus-visible:opacity-100">
            <Plus size={19} aria-hidden="true" />
          </span>
        </div>
      </Link>
      <div className="pt-4">
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-pine/70">
          {product.category.name}
        </p>
        <Link href={`/catalogo/${product.slug}`}>
          <h2 className="mt-1 font-heading text-lg font-semibold tracking-tight text-gunmetal transition hover:text-jungle">
            {product.name}
          </h2>
        </Link>
        <p className="mt-2 font-heading text-base font-semibold text-gunmetal">
          {formatPrice(product.price)}
        </p>
      </div>
    </article>
  );
}
