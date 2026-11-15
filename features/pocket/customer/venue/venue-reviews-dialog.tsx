"use client";

import { useEffect, useRef } from "react";
import { CornerDownRight, Star, X } from "lucide-react";
import type { PublicVenue } from "../../../../lib/public-catalog-api";
import { useI18n } from "../../i18n";
import type { ReviewsState } from "./use-public-venue";

export function VenueReviewsDialog({
  venue,
  reviews,
  onRetry,
  onClose,
}: {
  venue: PublicVenue;
  reviews: ReviewsState;
  onRetry: () => void;
  onClose: () => void;
}) {
  const { locale, t } = useI18n();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      className="venue-reviews-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="venue-reviews-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="venue-reviews-dialog-title"
      >
        <header>
          <h2 id="venue-reviews-dialog-title">{t("Рейтинг и отзывы")}</h2>
          <button ref={closeRef} type="button" aria-label={t("Закрыть")} onClick={onClose}>
            <X size={21} />
          </button>
        </header>
        <div className="venue-reviews-body">
          <div className="venue-reviews-summary">
            <div className="venue-reviews-score">
              <strong>{venue.review_count > 0 ? venue.rating.toFixed(1) : "—"}</strong>
              <Stars rating={Math.round(venue.rating)} size={14} />
              <span>{t("Оценок: {count}", { count: venue.review_count })}</span>
            </div>
            {/* Distribution of the reviews loaded so far (the API returns no histogram). */}
            <ol className="venue-reviews-bars" aria-hidden="true">
              {[5, 4, 3, 2, 1].map((stars) => {
                const count = reviews.items.filter((review) => review.rating === stars).length;
                const share = reviews.items.length ? (count / reviews.items.length) * 100 : 0;
                return (
                  <li key={stars}>
                    <span>{stars}</span>
                    <span className="venue-reviews-bar">
                      <span style={{ width: `${share}%` }} />
                    </span>
                    <span>{count}</span>
                  </li>
                );
              })}
            </ol>
          </div>
          <div className="venue-reviews-list">
            <h3>
              {t("Отзывы")} <span>{reviews.items.length || ""}</span>
            </h3>
            {reviews.loading ? (
              <p role="status">{t("Загружаем отзывы...")}</p>
            ) : reviews.error ? (
              <div role="alert">
                <p>{t("Не удалось загрузить отзывы")}</p>
                <button type="button" onClick={onRetry}>
                  {t("Повторить")}
                </button>
              </div>
            ) : reviews.items.length ? (
              reviews.items.map((review) => (
                <article key={review.id}>
                  <span className="venue-review-avatar" aria-hidden="true">
                    {t("Гость").slice(0, 1)}
                  </span>
                  <div className="venue-review-meta">
                    <div>
                      <strong>{t("Гость")}</strong>
                      <small>
                        {new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
                          new Date(review.created_at),
                        )}
                      </small>
                    </div>
                    <Stars
                      rating={review.rating}
                      size={14}
                      label={t("Оценка: {rating} из 5", { rating: review.rating })}
                    />
                  </div>
                  {review.body && <p>{review.body}</p>}
                  {review.owner_reply && (
                    <div className="venue-review-reply">
                      <CornerDownRight size={16} aria-hidden="true" />
                      <div>
                        <strong>{t("Ответ заведения")}</strong>
                        <p>{review.owner_reply}</p>
                      </div>
                    </div>
                  )}
                </article>
              ))
            ) : (
              <p>{t("Отзывов пока нет")}</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function Stars({ rating, size, label }: { rating: number; size: number; label?: string }) {
  return (
    <span
      className="venue-review-stars"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          size={size}
          className={index < rating ? "on" : ""}
          fill="currentColor"
          strokeWidth={0}
        />
      ))}
    </span>
  );
}
