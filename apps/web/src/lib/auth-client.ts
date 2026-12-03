import { signInSchema, signUpSchema, type SignInInput, type SignUpInput } from "@repo/contracts";
import { mergeVisitorCart } from "@/lib/cart-client";

const BASE = process.env["NEXT_PUBLIC_API_URL"] ?? "/api/v1";

type AuthPayload = {
  success?: boolean;
  message?: string;
  code?: string;
  user?: unknown;
  session?: unknown;
  url?: string;
  data?: {
    user?: unknown;
    session?: unknown;
  };
};

export class AuthRequestError extends Error {
  constructor(
    public readonly code: string,
    message = "Não foi possível concluir a autenticação."
  ) {
    super(message);
    this.name = "AuthRequestError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
  const payload = (await response.json().catch(() => null)) as AuthPayload | null;

  if (!response.ok) {
    throw new AuthRequestError(payload?.code ?? "AUTH_ERROR");
  }

  return payload as T;
}

export function signUp(input: SignUpInput) {
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) throw new AuthRequestError("VALIDATION_ERROR");

  const { phone, ...requiredFields } = parsed.data;
  const payload = phone ? { ...requiredFields, phone: phone.replace(/\D/g, "") } : requiredFields;

  return request<AuthPayload>("/auth/sign-up/email", {
    method: "POST",
    body: JSON.stringify(payload),
  }).then(async (result) => {
    await mergeVisitorCart().catch(() => undefined);
    return result;
  });
}

export function signIn(input: SignInInput) {
  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) throw new AuthRequestError("VALIDATION_ERROR");

  return request<AuthPayload>("/auth/sign-in/email", {
    method: "POST",
    body: JSON.stringify(parsed.data),
  }).then(async (result) => {
    await mergeVisitorCart().catch(() => undefined);
    return result;
  });
}

export async function signInWithGoogle(callbackURL = "/catalogo") {
  const redirectURL = new URL(callbackURL, window.location.origin).toString();
  const payload = await request<AuthPayload>("/auth/sign-in/social", {
    method: "POST",
    body: JSON.stringify({ provider: "google", callbackURL: redirectURL }),
  });

  if (!payload.url) throw new AuthRequestError("AUTH_REDIRECT_ERROR");
  window.location.assign(payload.url);
}

export function signOut() {
  return request<AuthPayload>("/auth/sign-out", { method: "POST" });
}

export function getSession() {
  return request<AuthPayload>("/auth/me").then(async (result) => {
    await mergeVisitorCart().catch(() => undefined);
    return result;
  });
}

export function getSafeRedirect(fallback = "/catalogo") {
  if (typeof window === "undefined") return fallback;
  const next = new URLSearchParams(window.location.search).get("next");
  return next?.startsWith("/") && !next.startsWith("//") ? next : fallback;
}
