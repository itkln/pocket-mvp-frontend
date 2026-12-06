"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { ChevronDown, Menu, UserRound, X } from "lucide-react";
import { localeOptions } from "@pocket/features/pocket/i18n";
import { LocaleFlag } from "@pocket/features/pocket/customer/locale-flag";
import type { Locale } from "@pocket/features/pocket/locales";
import { landingCopy, landingPath } from "./landing-copy";
import { LandingForm } from "./landing-form";
import { LandingHero, LandingTopics } from "./landing-hero";
import { privacyCopy, privacyPath } from "./privacy-copy";
import s from "./landing.module.css";

const lines = (items: string[]) => items.map((line) => <span key={line}>{line}</span>);
const broken = (items: string[]) =>
  items.map((line, i) => (
    <span key={line}>
      {i > 0 && <br />}
      {i > 0 ? " " : ""}
      {line}
    </span>
  ));

function LanguageMenu({
  locale,
  label,
  className = "",
}: {
  locale: Locale;
  label: string;
  className?: string;
}) {
  const current = localeOptions.find((option) => option.value === locale);
  return (
    <details className={`${s.language} ${className}`}>
      <summary aria-label={`${label}: ${current?.label}`}>
        {current?.short}
        <ChevronDown size={14} aria-hidden="true" />
      </summary>
      <ul>
        {localeOptions.map((option) => (
          <li key={option.value}>
            <a
              href={landingPath(option.value)}
              hrefLang={option.value === "ua" ? "uk" : option.value}
              lang={option.value === "ua" ? "uk" : option.value}
              aria-current={option.value === locale ? "true" : undefined}
            >
              <LocaleFlag locale={option.value} size={22} />
              {option.label}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}

function Brand() {
  return (
    <span className={s.brand}>
      <img src="/logo.svg" width="40" height="40" alt="" />
      Pocket
    </span>
  );
}

function Title({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <h2 className={`${s.title} ${className}`} data-reveal>
      {children}
    </h2>
  );
}

function SectionHead({
  label,
  title,
  aside,
}: {
  label: string;
  title: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <div className={s.sectionHead}>
      <div>
        <span className={s.eyebrow}>{label}</span>
        <Title className={s.titleLeft}>{title}</Title>
      </div>
      {aside && (
        <p className={s.sectionAside} data-reveal>
          {aside}
        </p>
      )}
    </div>
  );
}

type Piece = {
  name: string;
  x: number;
  y: number;
  w: number;
  r?: number;
  hx?: number;
  hy?: number;
};

function Icons({ pieces, className = "" }: { pieces: Piece[]; className?: string }) {
  return (
    <div className={`${s.icons} ${className}`} aria-hidden="true">
      {pieces.map((p, i) => (
        <img
          key={p.name}
          src={`/landing/icons/${p.name}.png`}
          alt=""
          loading="lazy"
          draggable="false"
          style={
            {
              left: `${p.x}%`,
              top: `${p.y}%`,
              width: `${p.w}%`,
              rotate: `${p.r ?? 0}deg`,
              animationDelay: `${i * -1.7}s`,
              "--hx": `${p.hx ?? 0}%`,
              "--hy": `${p.hy ?? 0}%`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

const art = {
  menu: [
    { name: "mobile", x: 24, y: 6, w: 60, r: -8 },
    { name: "bag", x: 0, y: 50, w: 42, r: 8 },
    { name: "star", x: 68, y: 0, w: 30, r: 14 },
  ],
  booking: [
    { name: "calendar", x: 6, y: 14, w: 64, r: -6 },
    { name: "clock", x: 50, y: 44, w: 46, r: 8 },
  ],
  team: [
    { name: "girl", x: 4, y: 22, w: 52, r: -6 },
    { name: "boy", x: 42, y: 30, w: 52, r: 6 },
    { name: "chat", x: 58, y: 0, w: 36, r: 10 },
  ],
  orders: [
    { name: "bell", x: 0, y: 0, w: 72, r: -10 },
    { name: "tick", x: 60, y: 52, w: 40, r: 8 },
  ],
  dish: [
    { name: "tea-cup", x: 20, y: 28, w: 64, r: -4 },
    { name: "notify-heart", x: 58, y: 0, w: 38, r: 10 },
    { name: "map-pin", x: 0, y: 6, w: 30, r: -10 },
  ],
  crew: [
    { name: "computer", x: 22, y: 20, w: 58, r: -4, hy: -4 },
    { name: "chat-bubble", x: 0, y: 0, w: 32, r: -10, hx: -18, hy: -10 },
    { name: "notify-heart", x: 70, y: 0, w: 30, r: 12, hx: 14, hy: -14 },
    { name: "rocket", x: 74, y: 56, w: 26, r: 18, hx: 18, hy: 6 },
    { name: "tick", x: 2, y: 62, w: 24, r: -8, hx: -16, hy: 8 },
  ],
  help: [{ name: "chat-bubble", x: 0, y: 0, w: 100, r: -8 }],
} satisfies Record<string, Piece[]>;

export default function Landing({ locale = "ru" }: { locale?: Locale }) {
  const c = landingCopy[locale];
  const login = `/${locale}/login`;
  const nav = [
    [c.nav.services, "#services"],
    [c.nav.vendor, "#vendor"],
    [c.nav.steps, "#how-connect"],
    [c.nav.dish, "#dish"],
    [c.nav.faq, "#help"],
  ];
  const root = useRef<HTMLDivElement>(null);
  const steps = useRef<HTMLElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [header, setHeader] = useState({ scrolled: false, hidden: false, onHero: true });
  const [activeStep, setActiveStep] = useState(0);
  const closeButton = useRef<HTMLButtonElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const pendingAnchor = useRef<string | null>(null);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const previousScrollBehavior = document.documentElement.style.scrollBehavior;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const reveal = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.setAttribute("data-visible", "true");
            reveal.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 },
    );
    element.querySelectorAll("[data-reveal]").forEach((node) => reveal.observe(node));
    element.dataset.motion = reduced.matches ? "reduced" : "ready";
    let lastY = window.scrollY;
    let frame = 0;
    const update = () => {
      const y = window.scrollY;
      const hidden = y > 120 && y > lastY + 3;
      const up = y < lastY - 3;
      const heroBottom = element.querySelector("section")?.getBoundingClientRect().bottom ?? 0;
      setHeader((previous) => {
        const next = {
          scrolled: y > 60,
          hidden: y < 120 || up ? false : hidden ? true : previous.hidden,
          onHero: heroBottom > 80,
        };
        return previous.scrolled === next.scrolled &&
          previous.hidden === next.hidden &&
          previous.onHero === next.onHero
          ? previous
          : next;
      });
      lastY = y;
      if (steps.current) {
        const rect = steps.current.getBoundingClientRect();
        const desktop = innerWidth >= 1280 && !reduced.matches;
        const progress = Math.max(
          0,
          Math.min(1, -rect.top / Math.max(1, rect.height - innerHeight)),
        );
        steps.current.style.setProperty("--progress", `${progress * 100}%`);
        if (desktop) setActiveStep(Math.min(2, Math.floor(progress * 3)));
        else {
          let index = 0;
          steps.current.querySelectorAll("[data-step]").forEach((node, i) => {
            if (node.getBoundingClientRect().top < innerHeight * 0.78) index = i;
          });
          setActiveStep(reduced.matches ? 2 : index);
        }
      }
      frame = 0;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onMotion = () => {
      document.documentElement.style.scrollBehavior = reduced.matches ? "auto" : "smooth";
      element.dataset.motion = reduced.matches ? "reduced" : "ready";
      onScroll();
    };
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    reduced.addEventListener("change", onMotion);
    onMotion();
    update();
    return () => {
      document.documentElement.style.scrollBehavior = previousScrollBehavior;
      reveal.disconnect();
      cancelAnimationFrame(frame);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      reduced.removeEventListener("change", onMotion);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) {
      const href = pendingAnchor.current;
      pendingAnchor.current = null;
      if (href) {
        const frame = requestAnimationFrame(() => {
          document.getElementById(href.slice(1))?.scrollIntoView({
            behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
          });
          history.pushState(null, "", href);
        });
        return () => cancelAnimationFrame(frame);
      }
      return;
    }
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
      if (event.key === "Tab") {
        const links = root.current?.querySelectorAll<HTMLElement>(
          `[data-mobile-menu] a, [data-mobile-menu] button`,
        );
        if (!links?.length) return;
        const first = links[0],
          last = links[links.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = previous;
      removeEventListener("keydown", key);
    };
  }, [menuOpen]);

  return (
    <div ref={root} className={s.page}>
      <a className={s.skip} href="#main">
        {c.skip}
      </a>
      <header
        className={`${s.header} ${header.onHero ? s.headerOnHero : s.headerScrolled} ${header.hidden && !menuOpen ? s.headerHidden : ""}`}
      >
        <div className={`${s.container} ${s.headerInner}`}>
          <a href="#main" aria-label={c.homeLabel}>
            <Brand />
          </a>
          <nav className={s.desktopNav} aria-label={c.navLabel}>
            {nav.map(([name, href]) => (
              <a href={href} key={href}>
                {name}
              </a>
            ))}
          </nav>
          <div className={s.headerActions}>
            <LanguageMenu locale={locale} label={c.languageLabel} />
            {header.scrolled ? (
              <>
                <Link className={s.accountIcon} href={login} aria-label={c.account}>
                  <UserRound size={24} />
                </Link>
                <a className={`${s.button} ${s.smallButton}`} href="#callback">
                  {c.connect}
                </a>
              </>
            ) : (
              <Link className={`${s.button} ${s.outline} ${s.smallButton}`} href={login}>
                {c.account}
              </Link>
            )}
          </div>
          <button
            ref={menuButton}
            className={s.burger}
            aria-label={c.menuOpen}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            onClick={() => setMenuOpen(true)}
          >
            <Menu size={26} strokeWidth={1.4} />
          </button>
        </div>
      </header>
      {menuOpen && (
        <div className={s.menuOverlay} onClick={() => setMenuOpen(false)}>
          <div
            id="mobile-nav"
            data-mobile-menu
            className={s.mobileMenu}
            role="dialog"
            aria-modal="true"
            aria-label={c.navLabel}
            onClick={(event) => event.stopPropagation()}
          >
            <div className={s.mobileMenuHead}>
              <Brand />
              <button
                ref={closeButton}
                className={s.burger}
                onClick={() => {
                  setMenuOpen(false);
                  menuButton.current?.focus();
                }}
                aria-label={c.menuClose}
              >
                <X />
              </button>
            </div>
            <nav>
              {nav.map(([name, href]) => (
                <a
                  key={href}
                  href={href}
                  onClick={(event) => {
                    event.preventDefault();
                    pendingAnchor.current = href;
                    setMenuOpen(false);
                  }}
                >
                  {name}
                </a>
              ))}
            </nav>
            <div className={s.mobileLanguages} aria-label={c.languageLabel}>
              {localeOptions.map((option) => (
                <a
                  key={option.value}
                  href={landingPath(option.value)}
                  hrefLang={option.value === "ua" ? "uk" : option.value}
                  aria-current={option.value === locale ? "true" : undefined}
                >
                  {option.short}
                </a>
              ))}
            </div>
            <div className={s.mobileButtons}>
              <Link className={`${s.button} ${s.outline}`} href={login}>
                {c.account}
              </Link>
              <a
                className={s.button}
                href="#callback"
                onClick={(event) => {
                  event.preventDefault();
                  pendingAnchor.current = "#callback";
                  setMenuOpen(false);
                }}
              >
                {c.start}
              </a>
            </div>
          </div>
        </div>
      )}
      <main id="main">
        <div className={s.introPin}>
          <LandingHero hero={c.hero} buttonClass={`${s.button} ${s.lightButton}`} />
          <section id="services" className={s.services}>
            <div className={s.container}>
              <LandingTopics topics={c.hero.topics} />
              <SectionHead
                label={c.services.label}
                title={lines(c.services.title)}
                aside={c.services.aside}
              />
              <div className={s.bento}>
                {[
                  {
                    title: broken(c.services.menu.title),
                    text: c.services.menu.text,
                    art: art.menu,
                    key: "menu",
                    href: "#dish",
                    className: `${s.bentoMain} ${s.serviceAccent}`,
                  },
                  {
                    title: broken(c.services.booking.title),
                    text: c.services.booking.text,
                    art: art.booking,
                    key: "booking",
                    href: "#vendor",
                    className: s.bentoSide,
                  },
                  {
                    title: broken(c.services.team.title),
                    text: c.services.team.text,
                    art: art.team,
                    key: "team",
                    href: "#team",
                    className: s.bentoSide,
                  },
                ].map((item) => (
                  <article key={item.key} className={`${s.serviceItem} ${item.className}`}>
                    <div className={s.serviceCard}>
                      <Icons pieces={item.art} className={s.serviceImage} />
                      <div className={s.serviceText}>
                        <h3>{item.title}</h3>
                        <p>{item.text}</p>
                        <a className={`${s.button} ${s.outline} ${s.cardButton}`} href={item.href}>
                          {c.more}
                        </a>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        </div>
        <section id="vendor" className={s.vendor}>
          <div className={s.container}>
            <SectionHead
              label={c.vendor.label}
              title={lines(c.vendor.title)}
              aside={
                <>
                  {c.vendor.aside}
                  <Link href={login} className={`${s.button} ${s.lightButton} ${s.headButton}`}>
                    {c.vendor.cta}
                  </Link>
                </>
              }
            />
            <div className={s.collage}>
              <div className={`${s.collageMedia} ${s.collageWide}`}>
                <img
                  src={`/landing/vendor-${locale}.webp`}
                  alt={c.vendor.vendorAlt}
                  loading="lazy"
                />
              </div>
              <div className={s.collageStat}>
                <strong>{c.vendor.menu.title}</strong>
                <p>{c.vendor.menu.text}</p>
              </div>
              <div className={`${s.collageMedia} ${s.collageSquare}`}>
                <img src={`/landing/dish-${locale}.webp`} alt={c.vendor.dishAlt} loading="lazy" />
              </div>
              <div className={`${s.collageStat} ${s.collageStatAccent}`}>
                <strong>{c.vendor.orders.title}</strong>
                <p>{c.vendor.orders.text}</p>
              </div>
              <div className={`${s.collageMedia} ${s.collageArt}`}>
                <Icons pieces={art.orders} className={s.collageIcons} />
              </div>
              <div className={s.collageStat}>
                <strong>{c.vendor.team.title}</strong>
                <p>{c.vendor.team.text}</p>
              </div>
            </div>
          </div>
        </section>
        <section id="how-connect" ref={steps} className={s.steps} aria-labelledby="steps-title">
          <div className={`${s.container} ${s.stepsSticky}`}>
            <div className={s.stepsIntro}>
              <span className={s.eyebrow}>{c.steps.label}</span>
              <h2 id="steps-title" className={`${s.title} ${s.titleLeft}`} data-reveal>
                {lines(c.steps.title)}
              </h2>
              <p className={s.stepsLead}>{c.steps.lead}</p>
              <a href="#callback" className={`${s.button} ${s.stepsButton}`}>
                {c.steps.cta}
              </a>
            </div>
            <div className={s.stepsContent}>
              <div className={s.progressTrack} aria-hidden="true">
                <div className={s.progressFill} />
              </div>
              <div className={s.stepsGrid}>
                {c.steps.items
                  .map(([title, description], i) => [`0${i + 1}`, title, description])
                  .map(([n, title, description], i) => (
                    <article
                      data-step
                      key={n}
                      className={`${s.step} ${i <= activeStep ? s.stepActive : ""}`}
                    >
                      <span className={s.stepNumber}>{n}</span>
                      <div>
                        <h3>{title}</h3>
                        <p>{description}</p>
                      </div>
                    </article>
                  ))}
              </div>
            </div>
          </div>
        </section>
        <section id="dish" className={s.duo}>
          <div className={s.container}>
            <SectionHead label={c.duo.label} title={lines(c.duo.title)} />
            <div className={s.duoGrid}>
              <article className={s.schoolCard}>
                <div className={s.schoolCopy}>
                  <h3>Pocket Dish</h3>
                  <p>{c.duo.dishText}</p>
                  <a href="#callback" className={`${s.button} ${s.outline} ${s.cardButton}`}>
                    {c.duo.dishCta}
                  </a>
                </div>
                <Icons pieces={art.dish} className={s.schoolImage} />
              </article>
              <article id="team" className={s.teamCard}>
                <div className={s.teamCopy}>
                  <h3>{c.duo.teamTitle}</h3>
                  <p>{c.duo.teamText}</p>
                  <a href="#callback" className={`${s.button} ${s.outline} ${s.cardButton}`}>
                    {c.duo.teamCta}
                  </a>
                </div>
                <Icons pieces={art.crew} className={s.teamArt} />
              </article>
            </div>
          </div>
        </section>
        <section id="help" className={s.help}>
          <div className={`${s.container} ${s.helpGrid}`}>
            <div className={s.helpAside}>
              <span className={s.eyebrow}>{c.faq.label}</span>
              <Title className={s.titleLeft}>{lines(c.faq.title)}</Title>
              <article className={s.helpCard}>
                <Icons pieces={art.help} className={s.helpImage} />
                <h3>{c.faq.cardTitle}</h3>
                <a href="#callback" className={`${s.button} ${s.cardButton}`}>
                  {c.faq.cardCta}
                </a>
              </article>
            </div>
            <div className={s.questions}>
              {c.faq.items.map(([q, a]) => (
                <details key={q}>
                  <summary>
                    {q}
                    <span>+</span>
                  </summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
        <section id="callback" className={s.callback}>
          <div className={s.container}>
            <div className={s.callbackPanel}>
              <div className={s.callbackCopy}>
                <span className={`${s.eyebrow} ${s.eyebrowLight}`}>{c.callback.label}</span>
                <Title className={s.titleLeft}>{lines(c.callback.title)}</Title>
                <p className={s.callbackDescription}>{c.callback.text}</p>
                <ul className={s.callbackList}>
                  {c.callback.list.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <LandingForm copy={c.form} locale={locale} />
            </div>
          </div>
        </section>
      </main>
      <footer className={s.footer}>
        <div className={s.container}>
          <div className={s.footerGrid}>
            <div className={s.footerInfo}>
              <a href="#main" aria-label={c.topLabel}>
                <Brand />
              </a>
              <p>
                {c.footer.text[0]}
                <br />
                {c.footer.text[1]}
              </p>
              <LanguageMenu locale={locale} label={c.languageLabel} className={s.languageUp} />
              <p>© {new Date().getFullYear()} Pocket</p>
            </div>
            <nav aria-label={c.footerNavLabel}>
              {nav.map(([name, href]) => (
                <a key={href} href={href}>
                  {name}
                </a>
              ))}
              <Link href={privacyPath(locale)}>{privacyCopy[locale].title}</Link>
            </nav>
            <div className={s.footerButtons}>
              <a className={`${s.button} ${s.smallButton}`} href="#callback">
                {c.steps.cta}
              </a>
              <Link className={`${s.button} ${s.outline} ${s.smallButton}`} href={login}>
                {c.account}
              </Link>
            </div>
          </div>
          <div className={s.footerMark} aria-hidden="true">
            pocket
          </div>
        </div>
      </footer>
    </div>
  );
}
