import { ChevronRight } from "lucide-react";
import type { LandingCopy } from "./landing-copy";
import s from "./landing-hero.module.css";

const times = ["19:00", "19:30", "20:00", "20:30", "21:00", "21:30"];
const tables = [
  { n: 1, x: 18, y: 18, w: 46, h: 46, round: true },
  { n: 2, x: 80, y: 18, w: 46, h: 46, round: true, busy: true },
  { n: 3, x: 18, y: 96, w: 108, h: 46 },
  { n: 6, x: 146, y: 30, w: 68, h: 68, picked: true },
  { n: 7, x: 254, y: 18, w: 46, h: 46, round: true },
  { n: 4, x: 156, y: 118, w: 46, h: 46, round: true, busy: true },
  { n: 5, x: 222, y: 118, w: 96, h: 46 },
];

// The first screen: the title, then four drawn cards of the apps, guests on the left and staff
// on the right. The cards are an illustration, so screen readers skip them.
export function LandingHero({
  hero,
  buttonClass,
}: {
  hero: LandingCopy["hero"];
  buttonClass: string;
}) {
  const c = hero.scene;
  return (
    <section className={s.intro} aria-labelledby="intro-title">
      <div className={s.text}>
        <span className={s.badge}>{hero.badge}</span>
        <h1 id="intro-title" className={s.title}>
          <span className={s.framed}>
            {hero.title[0]}
            <i />
            <i />
            <i />
            <i />
          </span>{" "}
          <span>{hero.title[1]}</span>
        </h1>
        <p className={s.description}>{hero.text}</p>
        <div className={s.buttons}>
          <a href="#callback" className={buttonClass}>
            {hero.cta}
          </a>
          <a href="#services" className={s.more}>
            {hero.more} <ChevronRight size={16} aria-hidden="true" />
          </a>
        </div>
      </div>
      <div className={s.legend}>
        <span>
          <i />
          {c.forGuests}
        </span>
        <span>
          {c.forTeam}
          <i />
        </span>
      </div>
      <div className={s.stage} aria-hidden="true">
        <div className={`${s.card} ${s.small} ${s.booking}`}>
          <div className={s.inner}>
            <div className={s.head}>
              <span className={s.dish}>Pocket Dish</span>
              <small>{c.booking}</small>
            </div>
            <b className={s.lead}>{c.bookingFor}</b>
            <div className={s.times}>
              {times.map((time) => (
                <span
                  key={time}
                  className={time === "19:30" ? s.chosen : time === "20:30" ? s.taken : undefined}
                >
                  {time}
                </span>
              ))}
            </div>
            <div className={s.book}>{c.book}</div>
          </div>
        </div>
        <div className={`${s.card} ${s.big} ${s.menu}`}>
          <div className={s.inner}>
            <div className={s.head}>
              <span className={s.dish}>Pocket Dish</span>
              <small>{c.byQr}</small>
            </div>
            <div className={s.venue}>
              <b>{c.venue}</b>
              <small>{c.menu}</small>
            </div>
            <div className={s.categories}>
              {c.categories.map((name, i) => (
                <span key={name} className={i === 0 ? s.chosen : undefined}>
                  {name}
                </span>
              ))}
            </div>
            {c.dishes.map(([name, note], i) => (
              <div key={name} className={`${s.row} ${i === 2 ? s.stopped : ""}`}>
                <span>
                  <b>{name}</b>
                  <small>{note}</small>
                </span>
                {i === 2 ? <small>{c.stop}</small> : <span className={s.plus}>+</span>}
              </div>
            ))}
          </div>
        </div>
        <div className={`${s.card} ${s.big} ${s.floor}`}>
          <div className={s.inner}>
            <div className={s.head}>
              <span className={s.vendor}>Pocket Vendor</span>
              <small className={s.blue}>● {c.bookings}</small>
            </div>
            <b className={s.lead}>{c.floor}</b>
            <div className={s.plan}>
              {tables.map((t) => (
                <span
                  key={t.n}
                  className={`${s.table} ${t.round ? s.round : ""} ${t.busy ? s.busy : ""} ${t.picked ? s.picked : ""}`}
                  style={{ left: t.x, top: t.y, width: t.w, height: t.h }}
                >
                  {t.n}
                </span>
              ))}
              <span className={s.reserved}>{c.reserved}</span>
            </div>
          </div>
        </div>
        <div className={`${s.card} ${s.small} ${s.team}`}>
          <div className={s.inner}>
            <div className={s.head}>
              <span className={s.vendor}>Pocket Vendor</span>
              <small>{c.orders}</small>
            </div>
            <div className={s.orders}>
              <div className={s.active}>
                <b>{c.table} 4</b>
                <small>{c.order}</small>
              </div>
              <div>
                <b>{c.table} 2</b>
                <small className={s.green}>{c.served}</small>
              </div>
            </div>
            {c.people.map(([name, role], i) => (
              <div key={name} className={s.person}>
                <i className={i ? s.dark : undefined}>{name[0]}</i>
                <span>
                  <b>{name}</b> · {role}
                </span>
                <small className={s.green}>● {c.online}</small>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// Opens the white part of the page: what Pocket has, as links to the sections below.
export function LandingTopics({ topics }: { topics: LandingCopy["hero"]["topics"] }) {
  const hrefs = ["#dish", "#services", "#vendor", "#vendor", "#team"];
  return (
    <div className={s.topics}>
      <span>{topics.title}</span>
      <div>
        {topics.items.map((item, i) => (
          <a key={item} href={hrefs[i]}>
            {item}
          </a>
        ))}
      </div>
    </div>
  );
}
