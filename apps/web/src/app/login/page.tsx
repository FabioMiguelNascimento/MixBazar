"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowSquareOut,
  EnvelopeSimple,
  GoogleLogo,
  LockKey,
} from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthShell } from "@/components/auth/auth-shell";
import { AuthRequestError, getSafeRedirect, signIn, signInWithGoogle } from "@/lib/auth-client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleGoogleSignIn() {
    setError(null);
    setIsSubmitting(true);

    try {
      await signInWithGoogle(getSafeRedirect());
    } catch {
      setError("Não foi possível continuar com o Google. Tente novamente em instantes.");
      setIsSubmitting(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await signIn({ email, password });
      router.push(getSafeRedirect());
      router.refresh();
    } catch (cause) {
      setError(
        cause instanceof AuthRequestError
          ? "E-mail ou senha inválidos. Confira seus dados e tente novamente."
          : "Não foi possível entrar agora. Tente novamente em instantes."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Bem-vindo de volta."
      description="Entre para continuar."
      image="https://images.unsplash.com/photo-1513201099705-a9746e1e201f?auto=format&fit=crop&w=1400&q=90"
      imageAlt="Cesta de presentes colorida"
      imageCaption="Encontre algo especial para cada momento."
      footer={
        <>
          Ainda não tem conta?{" "}
          <Link
            href="/cadastro"
            className="inline-flex items-center gap-1.5 font-medium text-jungle hover:text-pine"
          >
            Criar cadastro
            <ArrowSquareOut size={16} aria-hidden="true" />
          </Link>
        </>
      }
    >
      <form className="grid gap-5" onSubmit={handleSubmit}>
        <div className="grid gap-2">
          <Label htmlFor="login-email">E-mail</Label>
          <div className="relative">
            <EnvelopeSimple
              className="absolute left-3 top-1/2 -translate-y-1/2 text-pine"
              size={18}
              aria-hidden="true"
            />
            <Input
              id="login-email"
              className="h-11 pl-10"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="login-password">Senha</Label>
          <div className="relative">
            <LockKey
              className="absolute left-3 top-1/2 -translate-y-1/2 text-pine"
              size={18}
              aria-hidden="true"
            />
            <Input
              id="login-password"
              className="h-11 pl-10"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>
        </div>

        {error ? (
          <p
            className="rounded-input border border-danger-border bg-danger-bg px-3 py-2 text-sm text-danger-text"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        <Button type="submit" size="lg" disabled={isSubmitting} className="h-11 w-full">
          {isSubmitting ? "Entrando..." : "Entrar"}
          <ArrowRight size={17} aria-hidden="true" />
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3 text-xs text-pine/70">
        <span className="h-px flex-1 bg-border" />
        <span>ou</span>
        <span className="h-px flex-1 bg-border" />
      </div>

      <Button
        type="button"
        variant="outline"
        size="lg"
        disabled={isSubmitting}
        className="h-11 w-full"
        onClick={handleGoogleSignIn}
      >
        <GoogleLogo size={18} aria-hidden="true" />
        Continuar com Google
      </Button>
    </AuthShell>
  );
}
