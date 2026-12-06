"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, History, RotateCcw, X } from "lucide-react";
import {
  getPublicVenue,
  getPublicVenueMenu,
  type PublicMenuCategory,
  type PublicVenue,
} from "../../../../lib/public-catalog-api";
import { resolveTableQR, type TableOrder } from "../../../../lib/table-orders-api";
import { localeTags, useI18n } from "../../i18n";
import { TableHistoryList } from "./table-history-list";
import { TableOrderReceipt } from "./table-order-receipt";
import { useTableOrderHistory } from "./use-table-order-history";

export function VenueOrderHistoryDialog({
  venueID,
  qrToken,
  signedIn = true,
  onSignIn,
  onClose,
  onRepeat,
}: {
  venueID?: string;
  qrToken?: string;
  signedIn?: boolean;
  onSignIn?: () => void;
  onClose: () => void;
  // Only at a table: the order is repeated for this table after the guest checks it.
  onRepeat?: (order: TableOrder) => void;
}) {
  const { locale, t } = useI18n();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [resolvedVenue, setResolvedVenue] = useState<string>();
  const [resolveError, setResolveError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [selectedID, setSelectedID] = useState<string | null>(null);
  const [menu, setMenu] = useState<PublicMenuCategory[]>([]);
  const [venue, setVenue] = useState<PublicVenue | null>(null);
  const venueKey = venueID ?? resolvedVenue;
  const history = useTableOrderHistory(signedIn ? venueKey : undefined, true, () =>
    setSelectedID(null),
  );
  // Dish photos for the order cards and the venue header of the receipt; both are optional.
  const images = useMemo(
    () =>
      new Map(menu.flatMap((category) => category.items.map((item) => [item.id, item.image_url]))),
    [menu],
  );
  useEffect(() => {
    if (!venueKey) return;
    const controller = new AbortController();
    void getPublicVenueMenu(venueKey, controller.signal)
      .then((loaded) => {
        if (!controller.signal.aborted) setMenu(loaded);
      })
      .catch(() => undefined);
    void getPublicVenue(venueKey, controller.signal)
      .then((loaded) => {
        if (!controller.signal.aborted) setVenue(loaded);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [venueKey]);
  const selected = history.orders.find((order) => order.id === selectedID);
  useEffect(() => {
    if (venueID || !qrToken) return;
    const controller = new AbortController();
    void resolveTableQR(qrToken, controller.signal)
      .then((table) => {
        if (!controller.signal.aborted) setResolvedVenue(table.venue_id);
      })
      .catch(() => {
        if (!controller.signal.aborted) setResolveError(true);
      });
    return () => controller.abort();
  }, [venueID, qrToken, retry]);
  useEffect(() => {
    const dialog = dialogRef.current;
    const overflow = document.body.style.overflow;
    dialog?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog?.close();
      document.body.style.overflow = overflow;
    };
  }, []);
  useEffect(() => {
    closeRef.current?.focus();
  }, [selectedID]);
  return (
    <dialog
      ref={dialogRef}
      className="venue-table-order-dialog venue-table-history-dialog"
      aria-label={t("История заказов")}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom
        )
          onClose();
      }}
    >
      <div className="venue-table-order-panel">
        <header>
          {selected && (
            <button
              type="button"
              aria-label={t("Назад к истории заказов")}
              onClick={() => setSelectedID(null)}
            >
              <ArrowLeft size={22} aria-hidden="true" />
            </button>
          )}
          <div>
            <h2 id="dish-account-order-history">
              {selected ? t("Заказ №{number}", { number: selected.number }) : t("История заказов")}
            </h2>
          </div>
          <button ref={closeRef} type="button" aria-label={t("Закрыть")} onClick={onClose}>
            <X size={22} aria-hidden="true" />
          </button>
        </header>
        <div className="venue-table-cart-body">
          {!signedIn ? (
            <div className="venue-history-locked">
              <span aria-hidden="true">
                <History size={28} />
              </span>
              <h3>{t("Войдите, чтобы увидеть заказы")}</h3>
              <p>{t("История заказов и чеки сохраняются в вашем аккаунте.")}</p>
              <button type="button" onClick={onSignIn}>
                {t("Войти")}
              </button>
            </div>
          ) : selected ? (
            <TableOrderReceipt
              order={selected}
              variant="details"
              action={
                onRepeat && (
                  <button
                    type="button"
                    className="button primary"
                    onClick={() => onRepeat(selected)}
                  >
                    <RotateCcw size={18} aria-hidden="true" />
                    {t("Повторить заказ")}
                  </button>
                )
              }
              venue={
                venue
                  ? { name: venue.name, address: venue.address, logoURL: venue.logo_url }
                  : undefined
              }
            />
          ) : (
            <TableHistoryList
              orders={history.orders}
              images={images}
              loading={history.loading || (!venueID && !resolvedVenue && !resolveError)}
              error={resolveError || history.error}
              cursor={history.cursor}
              money={(minor, currency = "EUR") =>
                new Intl.NumberFormat(localeTags[locale], { style: "currency", currency }).format(
                  minor / 100,
                )
              }
              onRetry={() => {
                if (resolveError) {
                  setResolveError(false);
                  setRetry((value) => value + 1);
                } else history.refresh();
              }}
              onOpen={setSelectedID}
              onLoadMore={history.loadMore}
            />
          )}
        </div>
      </div>
    </dialog>
  );
}
