import type { ReactNode } from "react";
import Link from "next/link";

export function AuthShell({
  eyebrow,
  title,
  description,
  children,
  footer,
  image,
  imageAlt,
  imageCaption,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  children: ReactNode;
  footer: ReactNode;
  image: string;
  imageAlt: string;
  imageCaption: string;
}) {
  return (
    <main className="min-h-svh bg-background text-foreground">
      <div className="grid min-h-svh lg:grid-cols-[70%_30%]">
        <aside className="relative hidden lg:block">
          <img src={image} alt={imageAlt} className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-gunmetal/80 via-gunmetal/10 to-transparent" />
          <div className="absolute inset-x-10 bottom-10">
            <div className="inline-flex rounded-input bg-platinum/90 px-3 py-2">
              <img src="/LogoMix.svg" alt="Mix Bazar" className="h-8 w-auto" />
            </div>
            <p className="mt-2 max-w-md font-heading text-2xl font-semibold text-platinum md:text-3xl">
              {imageCaption}
            </p>
          </div>
        </aside>

        <section className="flex items-center justify-center px-6 py-12 md:px-10 md:py-16">
          <div className="w-full max-w-sm">
            <Link href="/catalogo" aria-label="Mix Bazar" className="inline-flex">
              <img src="/LogoMix.svg" alt="Mix Bazar" className="h-10 w-auto" />
            </Link>

            <div className="mt-6">
              {eyebrow ? (
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-jungle">
                  {eyebrow}
                </p>
              ) : null}
              <h1 className="mt-0 font-heading text-3xl font-semibold tracking-tight text-gunmetal">
                {title}
              </h1>
              <p className="mt-1 text-sm leading-6 text-pine/70">{description}</p>
            </div>

            <div className="mt-8">{children}</div>
            <div className="mt-6 text-center text-sm text-pine">{footer}</div>
          </div>
        </section>
      </div>
    </main>
  );
}
