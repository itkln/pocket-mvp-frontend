import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
  devices,
  expect,
  test as base,
  type Browser,
  type BrowserContext,
  type BrowserContextOptions,
  type Page,
} from "@playwright/test";

export const VENDOR = process.env.E2E_VENDOR_URL!;
export const DISH = process.env.E2E_DISH_URL!;

const phone = devices["iPhone 13"];
// Chrome with a phone's screen and touch. It is not Safari: iPhones are still checked by hand.
export const PHONE: BrowserContextOptions = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  hasTouch: true,
  isMobile: true,
  userAgent: phone.userAgent,
};

export type Account = {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  password: string;
};
export function newAccount(name: string): Account {
  return {
    first_name: "E2E",
    last_name: name,
    email: `ui-${name.toLowerCase()}-${randomUUID().slice(0, 8)}@pocket.local`,
    phone: "+421900111222",
    password: `Throwaway-${randomUUID()}`,
  };
}

type API = <T>(method: string, path: string, body?: unknown) => Promise<T>;
export function api(context: BrowserContext): API {
  return async (method, path, body) => {
    const response = await context.request.fetch(`${VENDOR}/api/v1${path}`, {
      method,
      headers: { Origin: VENDOR },
      data: body,
    });
    if (!response.ok())
      throw new Error(`${method} ${path}: ${response.status()} ${await response.text()}`);
    return response.status() === 204 ? undefined : await response.json();
  };
}

export type Venue = {
  id: string;
  name: string;
  owner: Account;
  ownerContext: BrowserContext;
  call: API;
  tableToken: (identifier: string) => Promise<string>;
};

// The surroundings of a test are prepared through the API; what is being tested is clicked.
export async function openVenue(browser: Browser): Promise<Venue> {
  const ownerContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const call = api(ownerContext);
  const owner = newAccount("Owner");
  await call("POST", "/auth/register", owner);
  // A zone where it is about noon now: "today" has slots and the venue is open whenever this runs.
  const offset = 11 - new Date().getUTCHours();
  const timezone = offset === 0 ? "Etc/GMT" : `Etc/GMT${offset > 0 ? "-" : "+"}${Math.abs(offset)}`;
  const opening_hours = Object.fromEntries(
    ["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map((day) => [
      day,
      { open: "08:00", close: "22:00" },
    ]),
  );
  const profile = {
    name: `UI Bistro ${randomUUID().slice(0, 8)}`,
    description: "",
    cuisine_type: "bistro",
    phone: "+421900000001",
    email: "bistro@pocket.local",
    address: "Testovacia 1",
    city: "Bratislava",
    postal_code: "81101",
    country_code: "SK",
    timezone,
    currency: "EUR",
    settings: { opening_hours, public_category: "restaurants" },
  };
  const { venue } = await call<{ venue: { id: string; settings: object } }>(
    "POST",
    "/owner/venues",
    { ...profile, status: "draft" },
  );
  const { category } = await call<{ category: { id: string } }>(
    "POST",
    `/venues/${venue.id}/categories`,
    { name: "Основное", sort_order: 0 },
  );
  for (const [index, [name, price_minor]] of [
    ["Борщ", 490] as const,
    ["Паста", 1150] as const,
  ].entries())
    await call("POST", `/venues/${venue.id}/menu-items`, {
      category_id: category.id,
      name,
      description: "",
      price_minor,
      currency: "EUR",
      is_popular: false,
      sort_order: index,
      image_url: "",
      portion_weight_g: null,
      energy_kcal: null,
      protein_g: null,
      fat_g: null,
      carbs_g: null,
    });
  await call("PUT", `/venues/${venue.id}/floor-plan`, {
    floor_plan: [
      {
        id: "hall",
        name: "Зал",
        fixtures: [],
        tables: [
          { id: "01", seats: 2, x: 10, y: 10 },
          { id: "02", seats: 4, x: 40, y: 10 },
        ],
      },
    ],
  });
  await call("PATCH", `/venues/${venue.id}`, {
    ...profile,
    status: "active",
    settings: {
      ...venue.settings,
      ...profile.settings,
      legal: {
        name: "UI s. r. o.",
        address: "Testovacia 1, Bratislava",
        ico: "12345679",
        dic: "2020202020",
        ic_dph: "",
      },
    },
  });
  return {
    id: venue.id,
    name: profile.name,
    owner,
    ownerContext,
    call,
    tableToken: async (table_identifier) => {
      const { qr } = await call<{ qr: { token?: string; url: string } }>(
        "POST",
        `/venues/${venue.id}/table-qr`,
        { table_identifier, rotate: false },
      );
      return qr.token ?? new URL(qr.url).pathname.split("/").filter(Boolean).at(-1)!;
    },
  };
}

// Any uncaught page error or a 5xx answer fails the test, even when the screen looks fine.
export function watch(page: Page, problems: string[]) {
  page.on("pageerror", (error) => problems.push(`${page.url()}: ${error.message}`));
  page.on("response", (response) => {
    if (response.status() >= 500) problems.push(`${response.status()} ${response.url()}`);
  });
}

type Fixtures = {
  problems: string[];
  openPage: (options?: BrowserContextOptions, context?: BrowserContext) => Promise<Page>;
  venue: Venue;
};
export const test = base.extend<Fixtures>({
  problems: async ({}, provide) => {
    const problems: string[] = [];
    await provide(problems);
    expect(problems, "page errors and failed answers").toEqual([]);
  },
  openPage: async ({ browser, problems }, provide) => {
    const own: BrowserContext[] = [];
    await provide(async (options, context) => {
      const target = context ?? (await browser.newContext({ locale: "ru-RU", ...options }));
      if (!context) own.push(target);
      const page = await target.newPage();
      watch(page, problems);
      return page;
    });
    await Promise.all(own.map((context) => context.close()));
  },
  venue: async ({ browser }, provide) => {
    const venue = await openVenue(browser);
    await provide(venue);
    await venue.ownerContext.close();
  },
});

// Dish writes "4,90 €" and Vendor "€4.90".
export const amount = (minor: number) =>
  new RegExp(`${Math.floor(minor / 100)}[.,]${String(minor % 100).padStart(2, "0")}`);

// The drag a guest makes on a phone; a tap on the button must not be enough.
export async function slide(page: Page, name: RegExp) {
  const button = page.getByRole("button", { name });
  // The sheet slides in: the drag needs the button at rest.
  await button.click({ trial: true });
  const box = (await button.boundingBox())!;
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + 30, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width - 4, y, { steps: 12 });
  await page.mouse.up();
}

export async function fillRegistration(page: Page, account: Account) {
  await page.getByLabel("Имя", { exact: true }).fill(account.first_name);
  await page.getByLabel("Фамилия").fill(account.last_name);
  await page.getByLabel("E-mail").fill(account.email);
  await page.getByPlaceholder("От 12 до 128 символов").fill(account.password);
  await page.getByPlaceholder("Повторите пароль").fill(account.password);
  await page.getByRole("checkbox").check();
}

// No mail leaves the stack: the links are in the API's log.
function lastLink(key: string) {
  const container = process.env.E2E_BACKEND_CONTAINER ?? "";
  if (!container.startsWith("pocket-e2e-")) throw new Error("not the disposable stack");
  const log = execFileSync("docker", ["logs", container], {
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: 1 << 26,
  }).toString();
  const link = [...log.matchAll(new RegExp(`${key}["=: ]+([^\\s"]+)`, "g"))].at(-1)?.[1];
  if (!link) throw new Error(`no ${key} in the log`);
  return link.replaceAll("\\u0026", "&");
}
export const lastInvitation = () => lastLink("invite_url");
export const lastPasswordReset = () => lastLink("reset_url");

export { expect };
