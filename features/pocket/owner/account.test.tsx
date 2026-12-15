import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  changeEmail,
  changePassword,
  disconnectGoogle,
  getOAuthProviders,
  requestPasswordReset,
  updateAvatar,
  updateProfile,
  type AuthUser,
} from "../../../lib/auth-api";
import { I18nProvider } from "../i18n";
import { AccountScreen } from "./account";

vi.mock("../../../lib/auth-api", async () => {
  const actual =
    await vi.importActual<typeof import("../../../lib/auth-api")>("../../../lib/auth-api");
  return {
    ...actual,
    changeEmail: vi.fn(),
    changePassword: vi.fn(),
    disconnectGoogle: vi.fn(),
    getOAuthProviders: vi.fn(),
    requestPasswordReset: vi.fn(),
    updateAvatar: vi.fn(),
    updateProfile: vi.fn(),
  };
});
vi.mock("next/navigation", () => ({
  usePathname: () => "/ru/owner/account",
  useRouter: () => ({ replace: vi.fn() }),
}));

const user: AuthUser = {
  id: "user-1",
  email: "owner@example.com",
  first_name: "Denis",
  last_name: "Itkin",
  role: "venue_owner",
  capabilities: ["customer", "owner"],
};

describe("AccountScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getOAuthProviders).mockResolvedValue(["google"]);
    window.history.replaceState(null, "", "/ru/owner/account");
    window.localStorage.clear();
  });

  it("changes the owner password from account settings", async () => {
    vi.mocked(changePassword).mockResolvedValue(undefined);
    const notify = vi.fn();
    render(
      <I18nProvider>
        <AccountScreen user={user} notify={notify} onUpdate={vi.fn()} />
      </I18nProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Безопасность" }));
    expect(screen.queryByText("Текущая сессия")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Изменить пароль" }));
    fireEvent.change(screen.getByLabelText("Текущий пароль"), {
      target: { value: "old secure password" },
    });
    fireEvent.change(screen.getByLabelText("Новый пароль"), {
      target: { value: "new secure password" },
    });
    fireEvent.change(screen.getByLabelText("Повторите новый пароль"), {
      target: { value: "new secure password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Сохранить пароль" }));

    await waitFor(() => {
      expect(changePassword).toHaveBeenCalledWith("old secure password", "new secure password");
      expect(notify).toHaveBeenCalledWith("Пароль изменен");
    });
  });

  it("changes the sign-in email after password confirmation", async () => {
    const updated = { ...user, email: "new@example.com" };
    vi.mocked(changeEmail).mockResolvedValue(updated);
    const notify = vi.fn();
    const onUpdate = vi.fn();
    render(
      <I18nProvider>
        <AccountScreen user={user} notify={notify} onUpdate={onUpdate} />
      </I18nProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Безопасность" }));
    fireEvent.click(screen.getByRole("button", { name: "Изменить e-mail" }));
    fireEvent.change(screen.getByLabelText("Новый e-mail"), {
      target: { value: "new@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Текущий пароль"), {
      target: { value: "old secure password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Сохранить e-mail" }));

    await waitFor(() => {
      expect(changeEmail).toHaveBeenCalledWith("old secure password", "new@example.com");
      expect(onUpdate).toHaveBeenCalledWith(updated);
      expect(notify).toHaveBeenCalledWith("E-mail изменен");
    });
  });

  it("offers a password by letter when the account opens only with Google", async () => {
    vi.mocked(requestPasswordReset).mockResolvedValue(undefined);
    const google = { ...user, has_password: false, providers: ["google"] };
    render(
      <I18nProvider>
        <AccountScreen user={google} notify={vi.fn()} onUpdate={vi.fn()} />
      </I18nProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Безопасность" }));
    expect(screen.getByText("Один способ входа")).toBeInTheDocument();
    expect(screen.getByText("Не задан — сейчас вы входите через Google")).toBeInTheDocument();
    expect(screen.getByText("Подключен")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Изменить e-mail" })).toBeDisabled();
    for (const name of ["Изменить пароль", "Отключить Google"])
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();

    fireEvent.click(screen.getAllByRole("button", { name: "Задать пароль" })[0]!);
    expect(await screen.findByRole("status")).toHaveTextContent("Проверьте почту");
    expect(requestPasswordReset).toHaveBeenCalledWith("owner@example.com", "ru", "vendor");
    expect(screen.queryByRole("button", { name: "Задать пароль" })).not.toBeInTheDocument();
  });

  it("disconnects Google when there is a password", async () => {
    const updated = { ...user, has_password: true, providers: [] };
    vi.mocked(disconnectGoogle).mockResolvedValue(updated);
    const onUpdate = vi.fn();
    render(
      <I18nProvider>
        <AccountScreen
          user={{ ...updated, providers: ["google"] }}
          notify={vi.fn()}
          onUpdate={onUpdate}
        />
      </I18nProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Безопасность" }));
    fireEvent.click(screen.getByRole("button", { name: "Отключить Google" }));
    await waitFor(() => expect(onUpdate).toHaveBeenCalledWith(updated));
  });

  it("opens security with the reason when Google was not connected", async () => {
    window.history.replaceState(null, "", "/ru/owner/account?google=email");
    render(
      <I18nProvider>
        <AccountScreen user={user} notify={vi.fn()} onUpdate={vi.fn()} />
      </I18nProvider>,
    );
    expect(await screen.findByRole("alert")).toHaveTextContent("с тем же e-mail");
    expect(await screen.findByRole("button", { name: "Подключить Google" })).toBeInTheDocument();
    expect(window.location.search).toBe("");
  });

  it("uploads a shared profile photo", async () => {
    const updated = { ...user, avatar_url: "http://localhost:8080/api/v1/auth/me/avatar?v=1" };
    vi.mocked(updateAvatar).mockResolvedValue(updated);
    const notify = vi.fn();
    const onUpdate = vi.fn();
    render(
      <I18nProvider>
        <AccountScreen user={user} notify={notify} onUpdate={onUpdate} />
      </I18nProvider>,
    );

    const photo = new File([new Uint8Array([1, 2, 3])], "avatar.png", { type: "image/png" });
    fireEvent.change(screen.getByLabelText("Изменить фотографию"), { target: { files: [photo] } });

    await waitFor(() => {
      expect(updateAvatar).toHaveBeenCalledWith(photo);
      expect(onUpdate).toHaveBeenCalledWith(updated);
      expect(notify).toHaveBeenCalledWith("Фотография обновлена");
    });
  });

  it("opens one section at a time on a phone and returns to the list", async () => {
    const wide = window.matchMedia;
    window.matchMedia = vi.fn().mockReturnValue({ matches: true }) as never;
    window.scrollTo = vi.fn() as never;
    try {
      const { container } = render(
        <I18nProvider>
          <AccountScreen user={user} notify={vi.fn()} onUpdate={vi.fn()} />
        </I18nProvider>,
      );
      const page = container.querySelector(".account-page");
      expect(page).not.toHaveClass("section-open");
      fireEvent.click(screen.getByRole("button", { name: "Безопасность" }));
      expect(page).toHaveClass("section-open");
      expect(window.location.search).toBe("?section=security");
      fireEvent.click(screen.getByRole("button", { name: "Изменить пароль" }));
      fireEvent.click(screen.getByRole("button", { name: "Назад" }));
      expect(screen.getByRole("button", { name: "Изменить пароль" })).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Назад" }));
      await waitFor(() => expect(page).not.toHaveClass("section-open"));
    } finally {
      window.matchMedia = wide;
    }
  });

  it("keeps language selection in the global header", () => {
    render(
      <I18nProvider>
        <AccountScreen user={user} notify={vi.fn()} onUpdate={vi.fn()} />
      </I18nProvider>,
    );

    expect(screen.queryByRole("button", { name: "Язык" })).not.toBeInTheDocument();
  });

  it("updates the shared profile", async () => {
    const updated = { ...user, first_name: "Denys", phone: "+421 900 123 456" };
    vi.mocked(updateProfile).mockResolvedValue(updated);
    const notify = vi.fn();
    const onUpdate = vi.fn();
    render(
      <I18nProvider>
        <AccountScreen user={user} notify={notify} onUpdate={onUpdate} />
      </I18nProvider>,
    );

    fireEvent.change(screen.getByLabelText("Имя"), { target: { value: "Denys" } });
    fireEvent.change(screen.getByLabelText("Телефон"), { target: { value: "+421 900 123 456" } });
    fireEvent.click(screen.getByRole("button", { name: "Сохранить изменения" }));

    await waitFor(() => {
      expect(updateProfile).toHaveBeenCalledWith({
        first_name: "Denys",
        last_name: "Itkin",
        phone: "+421 900 123 456",
      });
      expect(onUpdate).toHaveBeenCalledWith(updated);
      expect(notify).toHaveBeenCalledWith("Профиль сохранен");
    });
  });

  it("uses the Ukrainian shared-settings labels", async () => {
    render(
      <I18nProvider initialLocale="ua">
        <AccountScreen user={user} notify={vi.fn()} onUpdate={vi.fn()} />
      </I18nProvider>,
    );
    await waitFor(() => expect(screen.getAllByText("Налаштування").length).toBeGreaterThan(0));
    expect(screen.queryByText("Акаунт Pocket")).not.toBeInTheDocument();
  });

  it("switches interface animations off on this device and back on", () => {
    render(
      <I18nProvider>
        <AccountScreen user={user} notify={vi.fn()} onUpdate={vi.fn()} interfaceSettings />
      </I18nProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Интерфейс" }));
    const toggle = screen.getByRole("checkbox");
    expect(toggle).toBeChecked();

    fireEvent.click(toggle);
    expect(toggle).not.toBeChecked();
    expect(document.documentElement.dataset.motion).toBe("off");
    expect(window.localStorage.getItem("pocket:interface-motion")).toBe("off");

    fireEvent.click(toggle);
    expect(toggle).toBeChecked();
    expect(document.documentElement.dataset.motion).toBeUndefined();
    expect(window.localStorage.getItem("pocket:interface-motion")).toBeNull();
  });

  it("keeps the interface section out of the shared Dish settings", () => {
    render(
      <I18nProvider>
        <AccountScreen user={user} notify={vi.fn()} onUpdate={vi.fn()} />
      </I18nProvider>,
    );
    expect(screen.queryByRole("button", { name: "Интерфейс" })).not.toBeInTheDocument();
  });
});
