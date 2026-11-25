import { auth } from './auth.js';

const runIntegration = process.env['RUN_AUTH_INTEGRATION'] === '1';

describe.skipIf(!runIntegration)('Better Auth integration', () => {
  const email = `auth-integration-${Date.now()}@example.com`;
  const password = 'senha-segura-123';
  let sessionCookie = '';

  async function call(path: string, init?: RequestInit) {
    const headers = new Headers(init?.headers);
    headers.set('origin', 'http://localhost:3010');

    return auth.handler(
      new Request(`http://localhost:3001/v1/auth${path}`, {
        ...init,
        headers,
      }),
    );
  }

  it('registers, signs in, exposes the session and signs out', async () => {
    const registration = await call('/sign-up/email', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Cliente de Integração',
        email,
        password,
        phone: '51999999999',
      }),
    });

    expect(registration.status).toBe(200);
    const registrationPayload = await registration.json();
    expect(registrationPayload.user.email).toBe(email);
    expect(registrationPayload.user.role).toBe('CUSTOMER');
    expect(registrationPayload.user.phone).toBe('51999999999');

    sessionCookie = registration.headers.get('set-cookie') ?? '';
    expect(sessionCookie).toContain('better-auth.session_token=');

    const session = await auth.api.getSession({
      headers: new Headers({ cookie: sessionCookie }),
    });
    expect(session?.user.email).toBe(email);
    expect(session?.user.role).toBe('CUSTOMER');

    const signIn = await call('/sign-in/email', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    expect(signIn.status).toBe(200);
    const signInPayload = await signIn.json();
    expect(signInPayload.user.email).toBe(email);

    const signOut = await call('/sign-out', {
      method: 'POST',
      headers: { cookie: sessionCookie },
    });
    expect(signOut.status).toBe(200);

    const expiredSession = await auth.api.getSession({
      headers: new Headers({ cookie: sessionCookie }),
    });
    expect(expiredSession).toBeNull();
  });

  it('rejects invalid credentials generically', async () => {
    const response = await call('/sign-in/email', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'unknown@example.com',
        password: 'senha-incorreta',
      }),
    });

    expect(response.status).toBeGreaterThanOrEqual(400);
    const payload = await response.json();
    expect(payload.message).not.toContain('unknown@example.com');
    expect(payload.message).not.toContain('senha-incorreta');
  });

  it('allows registration without a phone number', async () => {
    const response = await call('/sign-up/email', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Cliente sem telefone',
        email: `auth-no-phone-${Date.now()}@example.com`,
        password,
      }),
    });

    expect(response.status).toBe(200);
    const payload = await response.json();
    expect(payload.user.phone).toBeNull();
  });
});
