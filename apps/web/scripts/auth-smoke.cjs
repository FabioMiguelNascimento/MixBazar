/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");

const webUrl = process.env.WEB_URL ?? "http://localhost:3010";
const browserPath = process.env.PLAYWRIGHT_CHROMIUM_PATH ?? "/usr/bin/google-chrome";
const email = `auth-e2e-${Date.now()}@example.com`;
const password = "senha-segura-123";

async function run() {
  const browser = await chromium.launch({
    executablePath: browserPath,
    headless: true,
  });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    await page.goto(`${webUrl}/cadastro?next=/`);
    await page.getByLabel("Nome").fill("Cliente E2E");
    await page.getByLabel("E-mail").fill(email);
    await page.getByLabel("Telefone").fill("11999999999");
    await page.getByLabel("Senha").fill("123");
    await page.getByRole("button", { name: "Criar conta" }).click();
    await page.getByRole("alert").filter({ hasText: "pelo menos 8 caracteres" }).waitFor();

    await page.getByLabel("Senha").fill(password);
    await page.getByRole("button", { name: "Criar conta" }).click();
    await page.waitForURL(`${webUrl}/`);
    await assertAuthenticated(page);

    await runMainJourney(page);

    await page.reload();
    await assertAuthenticated(page);

    const meResponse = await page.request.get(`${webUrl}/api/v1/auth/me`);
    const mePayload = await meResponse.json();
    const userId = mePayload.data.user.id;
    const ownProfile = await page.request.get(`${webUrl}/api/v1/auth/profile/${userId}`);
    assert.equal(ownProfile.status(), 200);
    const otherProfile = await page.request.get(`${webUrl}/api/v1/auth/profile/another-user`);
    assert.equal(otherProfile.status(), 403);

    const adminResponse = await page.request.get(`${webUrl}/api/v1/auth/admin-check`);
    assert.equal(adminResponse.status(), 403);
    const adminOnlyResponse = await page.request.get(`${webUrl}/api/v1/auth/admin-only-check`);
    assert.equal(adminOnlyResponse.status(), 403);

    const categoriesResponse = await page.request.get(`${webUrl}/api/v1/catalog/categories`);
    assert.equal(categoriesResponse.status(), 200);
    assert.equal((await categoriesResponse.json()).success, true);
    const productsResponse = await page.request.get(
      `${webUrl}/api/v1/catalog/products?search=flor`
    );
    assert.equal(productsResponse.status(), 200);
    assert.equal((await productsResponse.json()).success, true);
    const adminCatalogResponse = await page.request.post(
      `${webUrl}/api/v1/catalog/admin/categories`,
      { data: { name: "Flores", slug: `flores-${Date.now()}` } }
    );
    assert.equal(adminCatalogResponse.status(), 403);

    await page.getByRole("button", { name: "Sair" }).evaluate((button) => button.click());
    await page.locator('a[href="/login"]').waitFor();

    await page.goto(`${webUrl}/login`);
    await page.getByLabel("E-mail").fill(email);
    await page.getByLabel("Senha").fill("senha-incorreta");
    await page.getByRole("button", { name: "Entrar" }).click();
    await page.getByRole("alert").filter({ hasText: "E-mail ou senha inválidos" }).waitFor();

    await page.getByLabel("Senha").fill(password);
    await page.getByRole("button", { name: "Entrar" }).click();
    await page.waitForURL(`${webUrl}/`);
    await assertAuthenticated(page);

    console.log("Auth E2E smoke passed");
  } finally {
    await browser.close();
  }
}

async function runMainJourney(page) {
  const productsResponse = await page.request.get(`${webUrl}/api/v1/catalog/products`);
  assert.equal(productsResponse.status(), 200);
  const productsPayload = await productsResponse.json();
  const product = productsPayload.data?.find(
    (item) =>
      item.active &&
      item.available &&
      !item.variants.some((variant) => variant.active && variant.required),
  );
  if (!product) {
    console.log("Main journey skipped: no product without required options is seeded");
    return;
  }

  const cartResponse = await page.request.post(`${webUrl}/api/v1/carts`);
  assert.equal(cartResponse.status(), 201);
  const cart = (await cartResponse.json()).data;
  const addResponse = await page.request.post(`${webUrl}/api/v1/carts/${cart.id}/items`, {
    data: { productId: product.id, quantity: 1, selectedOptions: [] },
  });
  assert.equal(addResponse.status(), 201);

  const orderResponse = await page.request.post(`${webUrl}/api/v1/orders`, {
    data: { cartId: cart.id },
  });
  assert.equal(orderResponse.status(), 201);
  const order = (await orderResponse.json()).data;
  assert.equal(order.status, "REQUESTED");

  const firstHandoff = await page.request.get(
    `${webUrl}/api/v1/orders/${order.id}/whatsapp`,
  );
  const secondHandoff = await page.request.get(
    `${webUrl}/api/v1/orders/${order.id}/whatsapp`,
  );
  assert.equal(firstHandoff.status(), 200);
  assert.equal(secondHandoff.status(), 200);
  assert.equal(
    (await firstHandoff.json()).data.whatsappUrl,
    (await secondHandoff.json()).data.whatsappUrl,
  );
}

async function assertAuthenticated(page) {
  await page.getByRole("button", { name: "Sair" }).waitFor();
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
