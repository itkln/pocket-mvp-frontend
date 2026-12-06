import type { Page } from "@playwright/test";
import { amount, DISH, expect, PHONE, slide, test, VENDOR } from "./support";

const addSoup = async (guest: Page, token: string) => {
  await guest.goto(`${DISH}/ru/qr/${token}/menu`);
  await guest.getByRole("button", { name: "Добавить Борщ" }).click();
  await guest.getByRole("button", { name: /^Ваш заказ · 1/ }).click();
  return guest.getByRole("dialog", { name: "Ваш заказ" });
};
const send = /^Отправить заказ/;

test("a guest orders by QR, the staff serve and settle, the guest gets a receipt", async ({
  venue,
  openPage,
}) => {
  const token = await venue.tableToken("01");
  const guest = await openPage(PHONE);
  const staff = await openPage({}, venue.ownerContext);
  await staff.goto(`${VENDOR}/ru/owner/orders`);
  await expect(staff.getByRole("button", { name: "Активные 0" })).toBeVisible();

  // The guest comes from the QR and sends two soups with a comment.
  await guest.goto(`${DISH}/ru/qr/${token}`);
  await expect(guest.getByText(/^Стол 01 · /)).toBeVisible();
  await guest.getByRole("link", { name: "Заказать за стол" }).click();
  const cart = await addSoup(guest, token);
  await cart.getByRole("button", { name: "Добавить Борщ" }).click();
  await cart.getByLabel("Комментарий к заказу").fill("Без лука");
  await expect(cart.getByRole("button", { name: send })).toHaveAccessibleName(amount(980));
  await cart.getByRole("button", { name: send }).click();
  await expect(cart, "a tap must not send the order").toBeVisible();
  await slide(guest, send);
  await expect(guest.getByRole("button", { name: "Отследить заказ" })).toBeVisible();

  // It reaches the open Vendor screen by itself.
  await expect(staff.getByRole("button", { name: "Активные 1" })).toBeVisible({ timeout: 30_000 });
  await staff
    .getByRole("complementary", { name: "Очередь заказов" })
    .getByRole("button", { name: /01/ })
    .first()
    .click();
  await expect(staff.getByRole("region", { name: "Состав заказа" })).toContainText("Борщ");
  await expect(staff.getByText("Без лука").first()).toBeVisible();

  // Each step the staff click, the guest sees without reloading.
  await guest.getByRole("button", { name: "Отследить заказ" }).click();
  for (const [action, step] of [
    ["Заказ готовится", /Готов/],
    ["Заказ отдан", /Подан|Отдан/],
  ] as const) {
    await staff.getByRole("button", { name: action }).click();
    await expect(guest.locator('[aria-current="step"]')).toContainText(step, { timeout: 30_000 });
  }
  await staff.getByRole("button", { name: "Завершить заказ" }).click();

  // The bill: a 10% tip and a call to the staff.
  await guest.goto(`${DISH}/ru/qr/${token}/bill`);
  await expect(guest.getByRole("region", { name: "Общий счёт" })).toContainText(amount(980));
  await guest.getByText("10%", { exact: true }).click();
  await guest.getByRole("button", { name: /Выберите способ оплаты/ }).click();
  await guest.getByText("Наличными официанту").click();
  await guest.getByRole("button", { name: /^Оплатить \d/ }).click();
  await expect(guest.getByText("Сотрудник уже идёт")).toBeVisible();
  await expect(guest.locator(".dish-table-called-amount")).toContainText(amount(1078));

  // The staff confirm; a double click makes one payment.
  await staff
    .getByRole("listitem")
    .filter({ hasText: "Вызов в" })
    .getByRole("button")
    .click({ timeout: 30_000 });
  const settle = staff.getByRole("dialog", { name: "Расчёт · стол 01" });
  await expect(settle.getByRole("button", { name: /^Оплата .* получена/ })).toBeDisabled();
  await settle.getByText("Наличные").click();
  await settle.getByRole("button", { name: /^Оплата .* получена/ }).dblclick();
  await expect(settle).toBeHidden();
  await expect(staff.getByText(/Стол 01: оплата .* подтверждена/)).toBeVisible();

  // The guest's phone notices the payment and shows the receipt with the company details.
  await expect(guest.getByRole("heading", { name: "Оплата подтверждена" })).toBeVisible({
    timeout: 30_000,
  });
  await guest.getByRole("button", { name: /Чек визита/ }).click();
  const receipt = guest.getByRole("dialog");
  await expect(receipt).toContainText("IČO: 12345679");
  await expect(receipt).toContainText(amount(1078));
  await expect(receipt).toContainText("Борщ");

  await staff.goto(`${VENDOR}/ru/owner/payments`);
  await expect(staff.locator("main")).toContainText(amount(1078));
  const { payments } = await venue.call<{ payments: unknown[] }>(
    "GET",
    `/venues/${venue.id}/payments`,
  );
  expect(payments).toHaveLength(1);
});

for (const next of ["sends again", "reloads the page"] as const)
  test(`the answer to an order is lost and the guest ${next}: there is one order`, async ({
    venue,
    openPage,
  }) => {
    const token = await venue.tableToken("01");
    const guest = await openPage(PHONE);
    // The order reaches the server, but the phone loses the connection before the answer.
    let connected = false;
    await guest.route(/\/public\/table-orders$/, async (route) => {
      if (connected) return route.continue();
      await route.fetch();
      await route.abort("connectionreset");
    });
    await guest.route("**/public/table-orders/lookup", (route) =>
      connected ? route.continue() : route.abort("connectionreset"),
    );
    const cart = await addSoup(guest, token);
    await slide(guest, send);
    await expect(cart.getByText(/Повторите отправку/)).toBeVisible();
    connected = true;
    if (next === "sends again") {
      await slide(guest, send);
      await expect(guest.getByRole("button", { name: "Отследить заказ" })).toBeVisible();
    } else {
      await guest.reload();
      // The page finds the order by itself: nothing is left in the cart to send twice.
      await expect(guest.getByRole("button", { name: "Добавить Борщ" })).toBeVisible();
      await expect(guest.getByRole("button", { name: /^Ваш заказ/ })).toHaveCount(0);
    }
    const { orders } = await venue.call<{ orders: unknown[] }>("GET", `/venues/${venue.id}/orders`);
    expect(orders).toHaveLength(1);
  });

test("a dish taken off sale cannot be ordered from a menu opened earlier", async ({
  venue,
  openPage,
}) => {
  const token = await venue.tableToken("01");
  const guest = await openPage(PHONE);
  const staff = await openPage({}, venue.ownerContext);
  await addSoup(guest, token);
  await staff.goto(`${VENDOR}/ru/owner/menu`);
  const available = staff.getByRole("checkbox", { name: "Доступность позиции Борщ" });
  await available.click({ force: true });
  await expect(staff.getByRole("button", { name: /^Стоп-лист/ })).not.toContainText(
    "Все позиции доступны",
  );
  await slide(guest, send);
  await expect(guest.getByRole("button", { name: "Отследить заказ" })).toBeHidden();
  await expect(guest.getByRole("dialog", { name: "Ваш заказ" }).getByRole("alert")).toBeVisible();
  const { orders } = await venue.call<{ orders: unknown[] }>("GET", `/venues/${venue.id}/orders`);
  expect(orders).toHaveLength(0);
});
