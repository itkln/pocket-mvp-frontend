"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Check, ChevronRight, Receipt } from "lucide-react";
import { getTableReceipt, type TableReceipt } from "../../../../lib/table-orders-api";
import { useI18n } from "../../i18n";
import { itemsLabel } from "./table-order-receipt";
import { VisitReceipt } from "./visit-receipt";
import styles from "./bill-paid.module.css";

export type ClosedBill = { id: string; currency: string; called: boolean };

// The visit closed while the guest watched the bill: the confirmation, the receipt and the way on.
export function BillPaid({
  bill,
  menuPath,
  money,
}: {
  bill: ClosedBill;
  menuPath: string;
  money: (amount: number, currency: string) => string;
}) {
  const { t } = useI18n();
  const [receiptOpen, setReceiptOpen] = useState(false);
  // Only for the line under «Чек визита»; the dialog explains why a receipt cannot be read.
  const [receipt, setReceipt] = useState<TableReceipt>();
  useEffect(() => {
    const controller = new AbortController();
    void getTableReceipt(bill.id, controller.signal)
      .then((loaded) => {
        if (!controller.signal.aborted) setReceipt(loaded);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [bill.id]);
  return (
    <section className={`dish-bill-paid ${styles.paid}`}>
      <div className={styles.body}>
        <div className={styles.mark} aria-hidden="true">
          <span>
            <Check size={30} strokeWidth={2.2} />
          </span>
        </div>
        <h2>{t(bill.called ? "Оплата подтверждена" : "Счёт закрыт")}</h2>
        <p>
          {t(
            bill.called
              ? "Спасибо! Сотрудник подтвердил оплату. Новый заказ откроет новый счёт."
              : "Спасибо! Новый заказ откроет новый счёт.",
          )}
        </p>
        <span className={styles.zero}>
          {t("Текущий счёт")} <b>{money(0, bill.currency)}</b>
        </span>
        <button
          className={styles.receipt}
          type="button"
          aria-haspopup="dialog"
          onClick={() => setReceiptOpen(true)}
        >
          <span className={styles.receiptIcon} aria-hidden="true">
            <Receipt size={20} />
          </span>
          <span className={styles.receiptText}>
            <strong>{t("Чек визита")}</strong>
            {receipt && (
              <small>
                {t(itemsLabel(receipt.items.length))} ·{" "}
                {t("оплачено {amount}", { amount: money(receipt.total_minor, receipt.currency) })}
              </small>
            )}
          </span>
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      </div>
      <div className={styles.footer}>
        <Link className={styles.cta} href={menuPath}>
          {t("Открыть меню")}
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </div>
      {receiptOpen && <VisitReceipt billID={bill.id} onClose={() => setReceiptOpen(false)} />}
    </section>
  );
}
