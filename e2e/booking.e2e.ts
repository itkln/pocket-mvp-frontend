import type { Page } from "@playwright/test";
import { amount, DISH, expect, newAccount, PHONE, test, VENDOR } from "./support";

const pickSlot = (page: Page) =>
  page
    .getByRole("button", { name: /^\d\d:\d\d$/ })
    .nth(2)
    .click();
const bookings = async (page: Page) => {
  await page.goto(`${VENDOR}/ru/owner/bookings`);
  return page.getByRole("listitem").filter({ hasText: "Гостья" });
};

test("a phone booking with a preorder reaches Vendor and is seated there", async ({
  venue,
  openPage,
}) => {
  const guest = await openPage(PHONE);
  await guest.goto(`${DISH}/ru/r/${venue.id}/reservation`);
  await pickSlot(guest);
  const next = guest.getByRole("button", { name: "Продолжить к предзаказу" });
  await expect(next, "contacts are required").toBeDisabled();
  await guest.getByLabel("Имя").fill("Гостья");
  await guest.getByLabel("Телефон").fill("+421900333444");
  await next.click();
  await guest.getByRole("button", { name: "Добавить Паста" }).click();
  await guest.getByRole("button", { name: /^Продолжить/ }).click();
  const confirm = guest.getByRole("button", { name: /^Подтвердить бронь/ });
  await expect(confirm).toBeVisible();
  await confirm.dblclick();
  await expect(guest.getByRole("heading", { name: "Бронь подтверждена" })).toBeVisible();
  await expect(guest.getByRole("status").filter({ hasText: "Бронь подтверждена" })).toContainText(
    amount(1150),
  );
  await guest.reload();
  await expect(guest.getByRole("heading", { name: "Бронь подтверждена" })).toBeVisible();

  const staff = await openPage({}, venue.ownerContext);
  const card = await bookings(staff);
  await expect(card.filter({ hasText: "Предзаказ" })).toHaveCount(1);
  await expect(card.first()).toContainText(amount(1150));
  await card.getByRole("button", { name: "Посадить" }).first().click();
  await expect(staff.getByRole("heading", { name: "В заведении" })).toBeVisible();
  await staff.goto(`${VENDOR}/ru/owner/floor`);
  await expect(staff.getByRole("button", { name: /^Стол 0\d, (?!свободен)/ })).toHaveCount(1);
});

test("a registered guest books on a computer and cancels; Vendor sees it", async ({
  venue,
  openPage,
}) => {
  const guest = await openPage({ viewport: { width: 1440, height: 900 } });
  const account = newAccount("Guest");
  await guest.context().request.post(`${DISH}/api/v1/auth/register`, {
    headers: { Origin: DISH },
    data: account,
  });
  await guest.goto(`${DISH}/ru/r/${venue.id}`);
  await pickSlot(guest);
  await guest.getByRole("button", { name: "Продолжить", exact: true }).click();
  await guest.getByLabel("Имя").fill("Гостья");
  await guest.getByRole("button", { name: "День рождения" }).click();
  await guest.getByRole("button", { name: "Продолжить к предзаказу" }).click();
  await guest.getByRole("button", { name: "Забронировать без предзаказа" }).click();
  await expect(guest.getByRole("heading", { name: "Бронь подтверждена" })).toBeVisible();

  const staff = await openPage({}, venue.ownerContext);
  const card = await bookings(staff);
  await expect(card).toHaveCount(1);
  await expect(card).toContainText("День рождения");

  await guest.goto(`${DISH}/ru/r/${venue.id}/reservations`);
  await guest.getByRole("button", { name: /^Открыть бронь/ }).click();
  await guest.getByRole("button", { name: "Отменить бронь" }).click();
  const question = guest.getByText("Отменить бронь?");
  await expect(question).toBeVisible();
  await guest.getByRole("button", { name: "Отменить бронь" }).last().click();
  await expect(question).toBeHidden();
  await staff.getByRole("button", { name: "Обновить" }).click();
  await expect(staff.getByRole("heading", { name: "Завершённые и отменённые" })).toBeVisible();
  await expect(card.getByRole("button", { name: "Посадить" })).toHaveCount(0);
});

test("two guests choose the same table: the second one is told it is taken", async ({
  venue,
  openPage,
}) => {
  const fill = async () => {
    const page = await openPage(PHONE);
    await page.goto(`${DISH}/ru/r/${venue.id}/reservation`);
    // A party of four fits one table only.
    await page.getByRole("button", { name: "Увеличить количество гостей" }).click();
    await page.getByRole("button", { name: "Увеличить количество гостей" }).click();
    await expect(page.getByText("4 гостя")).toBeVisible();
    await page.waitForLoadState("networkidle");
    await pickSlot(page);
    await page.getByLabel("Имя").fill("Гостья");
    await page.getByLabel("Телефон").fill("+421900333444");
    await page.getByRole("button", { name: "Продолжить к предзаказу" }).click();
    return page;
  };
  const [first, second] = [await fill(), await fill()];
  const book = (page: Page) =>
    page.getByRole("button", { name: "Забронировать без предзаказа" }).click();
  await book(first);
  await expect(first.getByRole("heading", { name: "Бронь подтверждена" })).toBeVisible();
  await book(second);
  await expect(second.getByRole("alert").filter({ hasText: /стол|время/i })).toBeVisible();
  await expect(second.getByRole("heading", { name: "Бронь подтверждена" })).toBeHidden();
});
