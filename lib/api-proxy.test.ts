import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { proxyAPIRequest } from "./api-proxy";

const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockImplementation(async () => new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const send = (
  method: string,
  headers: Record<string, string>,
  path = ["auth", "logout"],
  search = "",
) =>
  proxyAPIRequest(
    new Request(`http://0.0.0.0:3000/api/v1/${path.map(encodeURIComponent).join("/")}${search}`, {
      method,
      headers: { host: "vendor.example", cookie: "pocket_session=s", ...headers },
    }),
    { params: Promise.resolve({ path }) },
  );

describe("mutations through the proxy", () => {
  it.each(["POST", "PUT", "PATCH", "DELETE"])("%s from another site is refused", async (method) => {
    for (const headers of [
      { origin: "https://attacker.example" },
      { origin: "https://dish.example" },
      { origin: "https://vendor.example.attacker.example" },
      { origin: "https://vendor.example:8443" },
      { origin: "null" },
      { origin: "" },
      { "sec-fetch-site": "same-site" },
      { "sec-fetch-site": "cross-site" },
      { origin: "http://vendor.example", "sec-fetch-site": "same-site" },
    ] as Record<string, string>[]) {
      const response = await send(method, headers);
      expect(response.status, JSON.stringify(headers)).toBe(403);
      expect((await response.json()).error.code).toBe("origin_not_allowed");
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    { origin: "https://vendor.example", "sec-fetch-site": "same-origin" },
    { origin: "https://vendor.example" },
    { host: "web:3000", "x-forwarded-host": "vendor.example", origin: "https://vendor.example" },
    { host: "192.168.1.5:3001", origin: "http://192.168.1.5:3001" },
    {},
  ] as Record<string, string>[])("the site's own request passes: %j", async (headers) => {
    expect((await send("POST", headers)).status).toBe(200);
    const sent = new Headers(fetchMock.mock.calls[0][1]?.headers);
    expect(sent.get("origin")).toBeNull();
    expect(sent.get("cookie")).toBe("pocket_session=s");
  });
});

it("reading is left to the browser: the answer carries no cross-origin permission", async () => {
  fetchMock.mockResolvedValue(
    new Response("{}", {
      headers: {
        "access-control-allow-origin": "https://attacker.example",
        "access-control-allow-credentials": "true",
      },
    }),
  );
  const response = await send("GET", { origin: "https://attacker.example" });
  expect(response.headers.get("access-control-allow-origin")).toBeNull();
  expect(response.headers.get("access-control-allow-credentials")).toBeNull();
});

it("every cookie and its attributes reach the browser unchanged", async () => {
  const cookies = [
    "pocket_session=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax",
    "pocket_table_guest=g; Path=/api/v1/public; HttpOnly; Secure; SameSite=Lax",
  ];
  const upstream = new Response("{}");
  for (const cookie of cookies) upstream.headers.append("set-cookie", cookie);
  fetchMock.mockResolvedValue(upstream);
  expect((await send("POST", {})).headers.getSetCookie()).toEqual(cookies);
});

it("a decoded segment stays inside its place in the path", async () => {
  await send("GET", {}, ["venues", "a/b?x=1#y"], "?locale=ru");
  expect(String(fetchMock.mock.calls[0][0])).toMatch(
    /\/api\/v1\/venues\/a%2Fb%3Fx%3D1%23y\?locale=ru$/,
  );
  fetchMock.mockClear();
  expect((await send("GET", {}, ["..", "..", "readyz"])).status).toBe(404);
  expect(fetchMock).not.toHaveBeenCalled();
});
