import {
  DISH,
  expect,
  fillRegistration,
  lastInvitation,
  newAccount,
  PHONE,
  test,
  VENDOR,
} from "./support";

test("an owner registers, signs out and signs in again", async ({ openPage }) => {
  const page = await openPage();
  const account = newAccount("Owner");
  await page.goto(`${VENDOR}/ru/register`);
  await fillRegistration(page, account);
  await page.getByPlaceholder("Повторите пароль").fill("something else");
  await page.getByRole("button", { name: "Зарегистрироваться" }).click();
  await expect(page.getByRole("alert").filter({ hasText: /парол/i })).toBeVisible();
  await page.getByPlaceholder("Повторите пароль").fill(account.password);
  await page.getByRole("button", { name: "Зарегистрироваться" }).click();
  await expect(page).not.toHaveURL(/register/);
  await page.context().clearCookies();
  await page.goto(`${VENDOR}/ru/owner/orders`);
  await expect(page, "without a session the workspace is closed").toHaveURL(/login|welcome/);
  await page.goto(`${VENDOR}/ru/login`);
  await page.getByLabel("E-mail").fill(account.email);
  await page.locator('input[type="password"]').fill("Wrong-password-1");
  await page.getByRole("button", { name: "Войти" }).click();
  await expect(page.getByRole("alert").filter({ hasText: /\S/ })).toBeVisible();
  await page.locator('input[type="password"]').fill(account.password);
  await page.getByRole("button", { name: "Войти" }).click();
  await expect(page).not.toHaveURL(/login/);
});

test("a new dish and a stop-listed one show up in the guest's menu", async ({
  venue,
  openPage,
}) => {
  const owner = await openPage({}, venue.ownerContext);
  await owner.goto(`${VENDOR}/ru/owner/menu`);
  await owner.getByRole("button", { name: "Добавить", exact: true }).click();
  const form = owner.getByRole("dialog", { name: "Новая позиция" });
  await form.getByLabel("Название").fill("Штрудель");
  await form.getByLabel(/^Цена · EUR/).fill("6.40");
  await form.getByRole("button", { name: "Добавить в меню" }).click();
  await expect(form).toBeHidden();
  await owner.getByRole("checkbox", { name: "Доступность позиции Борщ" }).click({ force: true });
  await expect(owner.getByRole("button", { name: /^Стоп-лист/ })).not.toContainText(
    "Все позиции доступны",
  );
  const guest = await openPage(PHONE);
  await guest.goto(`${DISH}/ru/qr/${await venue.tableToken("01")}/menu`);
  await expect(guest.getByRole("button", { name: "Добавить Штрудель" })).toBeVisible();
  await expect(guest.getByRole("button", { name: "Добавить Паста" })).toBeVisible();
  await expect(guest.getByRole("button", { name: "Добавить Борщ" })).toHaveCount(0);
});

test("an invited waiter accepts and works; after removal access is gone", async ({
  venue,
  openPage,
}) => {
  const owner = await openPage({}, venue.ownerContext);
  const account = newAccount("Waiter");
  await owner.goto(`${VENDOR}/ru/owner/team`);
  await owner.getByRole("button", { name: "Пригласить сотрудника" }).click();
  await owner.getByPlaceholder("Имя сотрудника").fill("Официант");
  await owner.getByPlaceholder("name@example.com").fill(account.email);
  await owner.getByRole("button", { name: "Отправить приглашение" }).click();
  await expect(owner.getByText(account.email).first()).toBeVisible();

  const waiter = await openPage();
  await waiter.goto(lastInvitation());
  await waiter.getByRole("link", { name: "Создать аккаунт" }).click();
  await fillRegistration(waiter, account);
  await waiter.getByRole("button", { name: "Зарегистрироваться" }).click();
  await waiter.getByRole("button", { name: "Принять приглашение" }).click();
  await expect(waiter).toHaveURL(/\/staff\//);
  await expect(waiter.getByRole("heading", { level: 1 }).first()).toBeVisible();
  for (const closed of ["Команда", "Платежи", "Аналитика"])
    await expect(waiter.getByRole("button", { name: closed, exact: true })).toHaveCount(0);

  const { staff } = await venue.call<{ staff: { id: string; email: string }[] }>(
    "GET",
    `/venues/${venue.id}/team`,
  );
  const member = staff.find(({ email }) => email === account.email)!;
  await venue.call("DELETE", `/venues/${venue.id}/team/${member.id}`);
  await waiter.reload();
  await expect(waiter.getByText(venue.name)).toHaveCount(0);
});
