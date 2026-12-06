import { DISH, expect, lastPasswordReset, newAccount, test, VENDOR } from "./support";

for (const [product, site, other] of [
  ["Dish", DISH, VENDOR],
  ["Vendor", VENDOR, DISH],
] as const) {
  test(`${product}: a password reset starts and ends on the same site`, async ({ openPage }) => {
    const page = await openPage();
    const account = newAccount(product);
    const created = await page
      .context()
      .request.post(`${site}/api/v1/auth/register`, { data: account, headers: { Origin: site } });
    expect(created.ok()).toBe(true);
    // Signed in somewhere else: the new password ends that session too.
    const elsewhere = await openPage();
    await elsewhere.context().request.post(`${site}/api/v1/auth/login`, {
      data: { email: account.email, password: account.password },
      headers: { Origin: site },
    });
    const session = async (p: typeof page) =>
      (await p.context().request.get(`${site}/api/v1/auth/me`)).status();
    expect(await session(elsewhere)).toBe(200);
    await page.context().clearCookies();

    await page.goto(`${site}/sk/forgot-password`);
    await page.getByLabel("E-mail").fill(account.email);
    const sent = page.waitForResponse((r) => r.url().endsWith("/auth/password-reset/request"));
    await page.locator('button[type="submit"]').click();
    expect((await sent).status()).toBe(202);
    const link = lastPasswordReset();
    expect(link).toContain(`${site}/sk/reset-password?token=`);

    await page.goto(link);
    const password = `Renewed-${account.password}`;
    await page.locator('input[name="password"]').fill(password);
    await page.locator('input[name="confirmPassword"]').fill(password);
    const saved = page.waitForResponse((r) => r.url().endsWith("/auth/password-reset/confirm"));
    await page.locator('button[type="submit"]').click();
    expect((await saved).status()).toBe(204);
    expect(await session(elsewhere), "older sessions are closed").toBe(401);
    await page.locator('a[href*="/sk/login"]').click();
    await expect(page).toHaveURL(new RegExp(`^${site}/sk/login`));
    await page.getByLabel("E-mail").fill(account.email);
    await page.locator('input[type="password"]').fill(password);
    await page.locator('button[type="submit"]').click();
    await expect(page).not.toHaveURL(/login/);
    expect(new URL(page.url()).origin).toBe(site);

    const cookies = (await page.context().cookies(`${site}/`)).filter(
      (c) => c.name === "pocket_session",
    );
    expect(cookies).toHaveLength(1);
    expect(cookies[0]).toMatchObject({
      domain: "localhost",
      path: "/",
      httpOnly: true,
      sameSite: "Lax",
    });
  });

  // Both sites are on localhost here, so the browser does send the cookie along: SameSite does not
  // help, as between sibling subdomains.
  test(`${product}: a page of the other site changes nothing here`, async ({ openPage }) => {
    const page = await openPage();
    const { request } = page.context();
    await request.post(`${site}/api/v1/auth/register`, {
      data: newAccount(product),
      headers: { Origin: site },
    });
    await page.goto(`${other}/ru/login`);
    const send = async (method: string, path: string) => {
      const answered = page.waitForResponse((r) => r.url() === `${site}/api/v1${path}`);
      await page.evaluate(
        ([url, verb]) => fetch(url, { method: verb, mode: "no-cors", credentials: "include" }),
        [`${site}/api/v1${path}`, method],
      );
      return (await answered).status();
    };
    expect(await send("GET", "/auth/me"), "the browser sends the cookie along").toBe(200);
    expect(await send("POST", "/auth/logout")).toBe(403);
    expect((await request.get(`${site}/api/v1/auth/me`)).status()).toBe(200);

    await page.goto(`${site}/ru/login`);
    const headers = (await request.get(`${site}/ru/login`)).headers();
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(headers["referrer-policy"]).toBe("same-origin");
    // The site's own sign-out works and removes the cookie.
    const own = await page.evaluate(
      async () => (await fetch("/api/v1/auth/logout", { method: "POST" })).status,
    );
    expect(own).toBe(204);
    expect((await page.context().cookies(site)).some((c) => c.name === "pocket_session")).toBe(
      false,
    );
    expect((await request.get(`${site}/api/v1/auth/me`)).status()).toBe(401);
  });
}
