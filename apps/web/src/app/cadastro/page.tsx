"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowSquareOut,
  EnvelopeSimple,
  LockKey,
  Phone,
  User,
} from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MaskitoInput } from "@/components/ui/maskito-input";
import { Label } from "@/components/ui/label";
import { AuthShell } from "@/components/auth/auth-shell";
import { AuthRequestError, getSafeRedirect, signUp } from "@/lib/auth-client";

const phoneMaskOptions = {
  mask: ["(", /\d/, /\d/, ")", " ", /\d/, /\d/, /\d/, /\d/, /\d/, "-", /\d/, /\d/, /\d/, /\d/],
};

export default function CadastroPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function update(field: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (form.password.length < 8) {
      setError("A senha precisa ter pelo menos 8 caracteres.");
      return;
    }

    setIsSubmitting(true);
    try {
      await signUp(form);
      router.push(getSafeRedirect());
      router.refresh();
    } catch (cause) {
      setError(
        cause instanceof AuthRequestError && cause.code === "USER_ALREADY_EXISTS"
          ? "Este e-mail já tem uma conta. Entre para continuar."
          : "Não foi possível criar sua conta agora. Confira os dados e tente novamente."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Crie sua conta."
      description="Cadastre-se para começar."
      image="https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=1400&q=90"
      imageAlt="Presente embalado"
      imageCaption="Um presente para cada momento."
      footer={
        <>
          Já tem uma conta?{" "}
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 font-medium text-jungle hover:text-pine"
          >
            Entrar
            <ArrowSquareOut size={16} aria-hidden="true" />
          </Link>
        </>
      }
    >
      <form className="grid gap-4" onSubmit={handleSubmit}>
        <Field id="signup-name" label="Nome" required icon={<User size={18} aria-hidden="true" />}>
          <Input
            id="signup-name"
            className="h-11 pl-10"
            autoComplete="name"
            value={form.name}
            onChange={(event) => update("name", event.target.value)}
            required
          />
        </Field>
        <Field
          id="signup-email"
          label="E-mail"
          required
          icon={<EnvelopeSimple size={18} aria-hidden="true" />}
        >
          <Input
            id="signup-email"
            className="h-11 pl-10"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={(event) => update("email", event.target.value)}
            required
          />
        </Field>
        <Field id="signup-phone" label="Telefone" icon={<Phone size={18} aria-hidden="true" />}>
          <MaskitoInput
            options={phoneMaskOptions}
            id="signup-phone"
            className="h-11 pl-10"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="(DD) 00000-0000"
            value={form.phone}
            onChange={(event) => update("phone", event.target.value)}
            required
          />
        </Field>
        <Field
          id="signup-password"
          label="Senha"
          required
          icon={<LockKey size={18} aria-hidden="true" />}
        >
          <Input
            id="signup-password"
            className="h-11 pl-10"
            type="password"
            autoComplete="new-password"
            value={form.password}
            onChange={(event) => update("password", event.target.value)}
            required
          />
        </Field>

        {error ? (
          <p
            className="rounded-input border border-danger-border bg-danger-bg px-3 py-2 text-sm text-danger-text"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        <Button type="submit" size="lg" disabled={isSubmitting} className="mt-2 h-11 w-full">
          {isSubmitting ? "Criando conta..." : "Criar conta"}
          <ArrowRight size={17} aria-hidden="true" />
        </Button>
      </form>
    </AuthShell>
  );
}

function Field({
  id,
  label,
  required = false,
  icon,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>
        {label}
        {required ? <span aria-hidden="true"> *</span> : null}
      </Label>
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-pine">{icon}</span>
        {children}
      </div>
    </div>
  );
}
