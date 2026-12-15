import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AuthPage from "./auth-page";
import { getOAuthProviders, login, register } from "../lib/auth-api";
import { APIError } from "../lib/api-client";
import { I18nProvider } from "../features/pocket/i18n";

const replace = vi.fn();
const refresh = vi.fn();

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace, refresh }) }));
vi.mock("next/image", () => ({
  default: ({
    priority,
    ...props
  }: React.ImgHTMLAttributes<HTMLImageElement> & { priority?: boolean }) => {
    void priority;
    return <span role="img" aria-label={props.alt ?? ""} />;
  },
}));
vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));
vi.mock("../lib/auth-api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../lib/auth-api")>();
  return { ...actual, login: vi.fn(), register: vi.fn(), getOAuthProviders: vi.fn() };
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getOAuthProviders).mockResolvedValue([]);
  window.localStorage.clear();
});

describe("AuthPage", () => {
  it("returns a Spots guest to the selected venue after sign in and carries context through auth links", async () => {
    const returnTo = `/ru/venue/casa?${new URLSearchParams({ from: "/ru/restaurants?q=pasta&filter=Итальянская" })}`;
    vi.mocked(login).mockResolvedValue({
      id: "1",
      email: "user@example.com",
      first_name: "Denis",
      last_name: "Itkin",
      role: "customer",
      capabilities: ["customer"],
    });
    render(<AuthPage mode="login" product="dish" returnTo={returnTo} />);
    expect(screen.getByRole("heading", { name: "Pocket" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Запомнить меня")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Войти" })).toHaveClass("not-ready");
    for (const name of ["Создать аккаунт", "Забыли пароль?"]) {
      const href = screen.getByRole("link", { name }).getAttribute("href")!;
      expect(new URL(href, "https://pocket.local").searchParams.get("returnTo")).toBe(returnTo);
    }
    fireEvent.change(screen.getByLabelText("E-mail"), { target: { value: "user@example.com" } });
    fireEvent.change(screen.getByLabelText("Пароль"), { target: { value: "a secure password" } });
    expect(screen.getByRole("button", { name: "Войти" })).not.toHaveClass("not-ready");
    fireEvent.click(screen.getByRole("button", { name: "Войти" }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith(returnTo));
  });

  it("returns a newly registered Spots user to the selected category and filters", async () => {
    const returnTo = "/ru/restaurants?q=pasta&filter=Open";
    vi.mocked(register).mockResolvedValue({
      id: "1",
      email: "user@example.com",
      first_name: "Denis",
      last_name: "Itkin",
      role: "customer",
      capabilities: ["customer"],
    });
    render(<AuthPage mode="register" product="dish" returnTo={returnTo} />);
    fireEvent.change(screen.getByLabelText("Имя"), { target: { value: "Denis" } });
    fireEvent.change(screen.getByLabelText("Фамилия"), { target: { value: "Itkin" } });
    fireEvent.change(screen.getByLabelText("E-mail"), { target: { value: "user@example.com" } });
    fireEvent.change(screen.getByLabelText("Пароль"), { target: { value: "a secure password" } });
    fireEvent.change(screen.getByLabelText("Повторите пароль"), {
      target: { value: "a secure password" },
    });
    fireEvent.click(screen.getByLabelText(/Я принимаю/));
    fireEvent.click(screen.getByRole("button", { name: "Зарегистрироваться" }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith(returnTo));
  });

  it("keeps Vendor authentication on its own home screen", async () => {
    vi.mocked(login).mockResolvedValue({
      id: "1",
      email: "user@example.com",
      first_name: "Denis",
      last_name: "Itkin",
      role: "customer",
      capabilities: ["customer"],
    });
    render(<AuthPage mode="login" product="vendor" returnTo="/ru/venue/casa" />);
    fireEvent.change(screen.getByLabelText("E-mail"), { target: { value: "user@example.com" } });
    fireEvent.change(screen.getByLabelText("Пароль"), { target: { value: "a secure password" } });
    fireEvent.click(screen.getByRole("button", { name: "Войти" }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/ru"));
  });

  it("does not register when passwords differ", async () => {
    render(<AuthPage mode="register" />);
    fireEvent.change(screen.getByLabelText("Имя"), { target: { value: "Denis" } });
    fireEvent.change(screen.getByLabelText("Фамилия"), { target: { value: "Itkin" } });
    fireEvent.change(screen.getByLabelText("E-mail"), { target: { value: "user@example.com" } });
    fireEvent.change(screen.getByLabelText("Пароль"), { target: { value: "a secure password" } });
    fireEvent.change(screen.getByLabelText("Повторите пароль"), {
      target: { value: "a different password" },
    });
    fireEvent.click(screen.getByLabelText(/Я принимаю/));
    fireEvent.click(screen.getByRole("button", { name: "Зарегистрироваться" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Пароли не совпадают");
    expect(register).not.toHaveBeenCalled();
  });

  it("registers one neutral account without an account role", async () => {
    vi.mocked(register).mockResolvedValue({
      id: "1",
      email: "user@example.com",
      first_name: "Denis",
      last_name: "Itkin",
      role: "customer",
      capabilities: ["customer"],
    });
    render(<AuthPage mode="register" />);
    expect(screen.queryByText("Выберите роль")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Имя"), { target: { value: "Denis" } });
    fireEvent.change(screen.getByLabelText("Фамилия"), { target: { value: "Itkin" } });
    fireEvent.change(screen.getByLabelText("E-mail"), { target: { value: "user@example.com" } });
    fireEvent.change(screen.getByLabelText("Пароль"), { target: { value: "a secure password" } });
    fireEvent.change(screen.getByLabelText("Повторите пароль"), {
      target: { value: "a secure password" },
    });
    fireEvent.click(screen.getByLabelText(/Я принимаю/));
    fireEvent.click(screen.getByRole("button", { name: "Зарегистрироваться" }));
    await waitFor(() =>
      expect(register).toHaveBeenCalledWith({
        first_name: "Denis",
        last_name: "Itkin",
        email: "user@example.com",
        password: "a secure password",
      }),
    );
    expect(replace).toHaveBeenCalledWith("/ru");
  });

  it("logs in and redirects after success", async () => {
    vi.mocked(login).mockResolvedValue({
      id: "1",
      email: "user@example.com",
      first_name: "Denis",
      last_name: "Itkin",
      role: "customer",
      capabilities: ["customer"],
    });
    render(<AuthPage mode="login" />);
    fireEvent.change(screen.getByLabelText("E-mail"), { target: { value: "user@example.com" } });
    fireEvent.change(screen.getByLabelText("Пароль"), { target: { value: "a secure password" } });
    fireEvent.click(screen.getByRole("button", { name: "Войти" }));
    await waitFor(() =>
      expect(login).toHaveBeenCalledWith("user@example.com", "a secure password"),
    );
    expect(replace).toHaveBeenCalledWith("/ru");
    expect(refresh).toHaveBeenCalled();
  });

  it("shows backend errors in the language selected in the URL", async () => {
    vi.mocked(login).mockRejectedValue(
      new APIError("invalid_credentials", "Неверный e-mail или пароль", 401),
    );
    render(
      <I18nProvider initialLocale="en">
        <AuthPage mode="login" />
      </I18nProvider>,
    );

    fireEvent.change(await screen.findByLabelText("E-mail"), {
      target: { value: "user@example.com" },
    });
    fireEvent.change(await screen.findByLabelText("Password"), {
      target: { value: "wrong password" },
    });
    fireEvent.click(await screen.findByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Incorrect e-mail or password");
    expect(screen.getByRole("alert")).not.toHaveTextContent("Неверный");
  });

  it("links the login form to password recovery in the active locale", () => {
    render(
      <I18nProvider initialLocale="sk">
        <AuthPage mode="login" />
      </I18nProvider>,
    );
    expect(screen.getByRole("link", { name: "Zabudli ste heslo?" })).toHaveAttribute(
      "href",
      "/sk/forgot-password",
    );
  });

  it("offers Google only where it is configured and comes back to the same page", async () => {
    const { unmount } = render(<AuthPage mode="login" product="dish" />);
    await waitFor(() => expect(getOAuthProviders).toHaveBeenCalled());
    expect(screen.queryByRole("link", { name: "Продолжить с Google" })).not.toBeInTheDocument();
    unmount();

    vi.mocked(getOAuthProviders).mockResolvedValue(["google"]);
    render(<AuthPage mode="login" product="dish" returnTo="/ru/r/casa/menu" />);
    const link = await screen.findByRole("link", { name: "Продолжить с Google" });
    const url = new URL(link.getAttribute("href")!, "https://pocket.local");
    expect(url.pathname).toBe("/api/v1/auth/oauth/google/start");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      product: "dish",
      locale: "ru",
      returnTo: "/ru/r/casa/menu",
    });
  });

  it("explains why Google sign-in did not work and ignores unknown reasons", () => {
    const { unmount } = render(<AuthPage mode="login" oauthError="oauth_email" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Аккаунт с этим e-mail уже есть");
    unmount();
    render(<AuthPage mode="login" oauthError="something-else" />);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("says the server is unavailable when the app could not check the session", () => {
    render(
      <I18nProvider initialLocale="en">
        <AuthPage mode="login" unavailable />
      </I18nProvider>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("The server is temporarily unavailable");
  });
});
