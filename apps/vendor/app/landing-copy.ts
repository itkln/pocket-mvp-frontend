import type { ContactChannel } from "@pocket/lib/pilot-requests-api";
import type { Locale } from "@pocket/features/pocket/locales";

type Lines = string[];
type Service = { title: Lines; text: string };
type Stat = { title: string; text: string };

export type LandingCopy = {
  meta: { title: string; description: string };
  skip: string;
  homeLabel: string;
  topLabel: string;
  navLabel: string;
  footerNavLabel: string;
  menuOpen: string;
  menuClose: string;
  languageLabel: string;
  nav: { services: string; vendor: string; steps: string; dish: string; faq: string };
  account: string;
  connect: string;
  start: string;
  more: string;
  hero: {
    badge: string;
    title: [string, string];
    text: string;
    cta: string;
    more: string;
    scene: {
      forGuests: string;
      forTeam: string;
      booking: string;
      bookingFor: string;
      book: string;
      byQr: string;
      venue: string;
      menu: string;
      categories: Lines;
      dishes: [string, string][];
      stop: string;
      bookings: string;
      floor: string;
      reserved: string;
      orders: string;
      table: string;
      order: string;
      served: string;
      people: [string, string][];
      online: string;
    };
    topics: { title: string; items: Lines };
  };
  services: {
    label: string;
    title: Lines;
    aside: string;
    menu: Service;
    booking: Service;
    team: Service;
  };
  vendor: {
    label: string;
    title: Lines;
    aside: string;
    cta: string;
    vendorAlt: string;
    dishAlt: string;
    menu: Stat;
    orders: Stat;
    team: Stat;
  };
  steps: {
    label: string;
    title: Lines;
    lead: string;
    cta: string;
    items: [string, string][];
  };
  duo: {
    label: string;
    title: Lines;
    dishText: string;
    dishCta: string;
    teamTitle: string;
    teamText: string;
    teamCta: string;
  };
  faq: {
    label: string;
    title: Lines;
    cardTitle: string;
    cardCta: string;
    items: [string, string][];
  };
  callback: { label: string; title: Lines; text: string; list: Lines };
  form: {
    intent: string;
    pilot: string;
    contactMe: string;
    name: string;
    channel: string;
    contact: Record<ContactChannel, string>;
    venue: string;
    wishes: string;
    message: string;
    consent: string;
    submitPilot: string;
    submitContact: string;
    sending: string;
    doneTitle: string;
    donePilot: string;
    doneContact: string;
    again: string;
    errors: {
      name: string;
      contact: Record<ContactChannel, string>;
      consent: string;
      limit: string;
      send: string;
    };
  };
  footer: { text: Lines };
};

const ru: LandingCopy = {
  meta: {
    title: "Pocket — сервисы для вашего ресторана",
    description:
      "Меню по QR-коду, заказы, бронирования и команда. Развивайте ресторан с Pocket Vendor и Pocket Dish.",
  },
  skip: "К содержимому",
  homeLabel: "Pocket — главная",
  topLabel: "Pocket — наверх",
  navLabel: "Основная навигация",
  footerNavLabel: "Ссылки в подвале",
  menuOpen: "Открыть меню",
  menuClose: "Закрыть меню",
  languageLabel: "Язык",
  nav: {
    services: "сервисы",
    vendor: "Pocket Vendor",
    steps: "как начать",
    dish: "Pocket Dish",
    faq: "вопросы",
  },
  account: "личный кабинет",
  connect: "протестировать пилот",
  start: "оставить заявку",
  more: "подробнее",
  hero: {
    badge: "для ресторанов, кафе и баров",
    title: ["ваш ресторан", "работает как часы"],
    text: "меню по QR-коду, бронирования, план зала и команда — в одном Pocket, без лишних таблиц и чатов",
    cta: "протестировать пилот",
    more: "посмотреть, что внутри",
    scene: {
      forGuests: "Pocket Dish — для гостей",
      forTeam: "Pocket Vendor — для команды",
      booking: "бронь столика",
      bookingFor: "пятница · 4 гостя",
      book: "забронировать",
      byQr: "открыто по QR · стол 4",
      venue: "кафе «Сезоны»",
      menu: "меню",
      categories: ["закуски", "горячее", "десерты", "бар"],
      dishes: [
        ["тартар из говядины", "с желтком и тостом"],
        ["брускетта с томатами", "базилик, оливковое масло"],
        ["суп дня", "закончился на сегодня"],
      ],
      stop: "стоп",
      bookings: "3 брони",
      floor: "план зала · сегодня",
      reserved: "столик на 19:30 ✓",
      orders: "заказы",
      table: "стол",
      order: "тартар, брускетта",
      served: "подано",
      people: [
        ["Анна", "официант"],
        ["Игорь", "менеджер"],
      ],
      online: "онлайн",
    },
    topics: {
      title: "всё для зала, кухни и управляющего",
      items: ["QR-меню", "бронирования", "план зала", "заказы и стоп-лист", "роли команды"],
    },
  },
  services: {
    label: "01 — сервисы",
    title: ["что умеет", "Pocket"],
    aside: "три инструмента, которые закрывают ежедневные задачи зала, кухни и управляющего",
    menu: {
      title: ["Меню", "и заказы"],
      text: "гости открывают меню по QR-коду в Pocket Dish, а вы меняете блюда, цены и стоп-лист за пару кликов",
    },
    booking: { title: ["Бронирования"], text: "столы, время и загрузка зала — на одном экране" },
    team: { title: ["Работа", "команды"], text: "роли и доступы для зала и кухни в Pocket Vendor" },
  },
  vendor: {
    label: "02 — Pocket Vendor",
    title: ["пульт управления", "вашим рестораном"],
    aside:
      "меню, заказы и план зала — в одном кабинете. Гости сразу видят изменения на странице ресторана в Pocket Dish.",
    cta: "открыть кабинет",
    vendorAlt: "Пример экрана меню Pocket Vendor",
    dishAlt: "Пример страницы ресторана Pocket Dish",
    menu: { title: "меню", text: "блюда, категории и стоп-лист" },
    orders: { title: "заказы", text: "весь поток — перед глазами" },
    team: { title: "команда", text: "сотрудники, роли и общий ритм" },
  },
  steps: {
    label: "03 — как начать",
    title: ["три шага", "до первого гостя"],
    lead: "оставьте контакты, и мы поможем запустить пилот в вашем ресторане",
    cta: "оставить заявку",
    items: [
      ["оставьте заявку на пилот", "свяжемся, ответим на вопросы и откроем доступ к Pocket Vendor"],
      [
        "загрузите меню, расставьте столы и пригласите команду",
        "каждый сотрудник получит доступ только к своим задачам",
      ],
      [
        "распечатайте QR-код и встречайте гостей",
        "меню и бронирования сразу станут доступны в Pocket Dish",
      ],
    ],
  },
  duo: {
    label: "04 — гостям и команде",
    title: ["удобно гостям,", "понятно команде"],
    dishText:
      "страница ресторана, меню и бронирование столика. Открывается по ссылке или QR-коду — прямо в браузере, без приложений",
    dishCta: "попробовать Pocket Dish",
    teamTitle: "вся команда в одном пространстве",
    teamText: "приглашайте сотрудников в Pocket Vendor и назначайте каждому свою роль",
    teamCta: "попробовать с командой",
  },
  faq: {
    label: "05 — вопросы",
    title: ["коротко", "о главном"],
    cardTitle: "остались вопросы? напишите нам, и мы свяжемся с вами",
    cardCta: "оставить контакты",
    items: [
      [
        "нужно ли гостям скачивать приложение?",
        "Нет. Pocket Dish открывается в браузере по ссылке или QR-коду. Гости могут посмотреть меню и перейти к заказу.",
      ],
      [
        "можно ли обновлять меню самостоятельно?",
        "Да. В Pocket Vendor можно добавлять и редактировать блюда, категории и цены, а также менять доступность позиций.",
      ],
      [
        "как добавить сотрудников?",
        "Пригласите сотрудников в разделе команды Pocket Vendor и назначьте роли. Каждый участник получит доступ к нужным ему инструментам.",
      ],
      [
        "подойдёт ли Pocket небольшому кафе?",
        "Да. Можно начать только с меню по QR-коду, а бронирования и команду подключить позже, когда понадобятся.",
      ],
      [
        "сколько времени занимает подключение?",
        "Обычно хватает одного вечера: после заявки мы откроем доступ, останется загрузить меню и распечатать QR-коды для столов.",
      ],
    ],
  },
  callback: {
    label: "06 — пилот",
    title: ["протестируйте", "Pocket в своём", "ресторане"],
    text: "оставьте контакты: расскажем о пилоте и поможем с подключением",
    list: ["меню по QR-коду", "бронирования столов", "роли для команды"],
  },
  form: {
    intent: "Что вас интересует?",
    pilot: "Тест пилота",
    contactMe: "Связаться со мной",
    name: "Имя",
    channel: "Как с вами связаться?",
    contact: {
      telegram: "Telegram: имя или номер",
      whatsapp: "Номер WhatsApp",
      email: "E-mail",
    },
    venue: "Ресторан",
    wishes: "Что хотите протестировать",
    message: "Сообщение",
    consent: "Согласен на обработку данных, чтобы со мной связались",
    submitPilot: "Хочу протестировать",
    submitContact: "Отправить",
    sending: "Отправляем…",
    doneTitle: "Спасибо, заявка отправлена",
    donePilot: "Свяжемся с вами, чтобы обсудить пилот.",
    doneContact: "Напишем вам по указанному контакту.",
    again: "Отправить ещё одну",
    errors: {
      name: "Укажите имя",
      contact: {
        telegram: "Укажите имя пользователя или номер с кодом страны",
        whatsapp: "Укажите номер с кодом страны, например +421…",
        email: "Укажите корректный e-mail",
      },
      consent: "Нужно согласие, чтобы мы могли связаться",
      limit: "Слишком много заявок. Попробуйте позже.",
      send: "Не удалось отправить. Проверьте связь и попробуйте ещё раз.",
    },
  },
  footer: { text: ["Pocket Vendor и Pocket Dish —", "инструменты для ресторана и его гостей."] },
};

const en: LandingCopy = {
  meta: {
    title: "Pocket — tools for your restaurant",
    description:
      "QR menus, orders, reservations and your team in one place. Grow your restaurant with Pocket Vendor and Pocket Dish.",
  },
  skip: "Skip to content",
  homeLabel: "Pocket — home",
  topLabel: "Pocket — back to top",
  navLabel: "Main navigation",
  footerNavLabel: "Footer links",
  menuOpen: "Open menu",
  menuClose: "Close menu",
  languageLabel: "Language",
  nav: {
    services: "features",
    vendor: "Pocket Vendor",
    steps: "get started",
    dish: "Pocket Dish",
    faq: "FAQ",
  },
  account: "sign in",
  connect: "try the pilot",
  start: "leave a request",
  more: "learn more",
  hero: {
    badge: "for restaurants, cafés and bars",
    title: ["your restaurant", "runs like clockwork"],
    text: "QR menu, reservations, floor plan and team — in one Pocket, no more spreadsheets and group chats",
    cta: "try the pilot",
    more: "see what’s inside",
    scene: {
      forGuests: "Pocket Dish — for guests",
      forTeam: "Pocket Vendor — for your team",
      booking: "table booking",
      bookingFor: "Friday · 4 guests",
      book: "book a table",
      byQr: "opened by QR · table 4",
      venue: "Seasons café",
      menu: "menu",
      categories: ["starters", "mains", "desserts", "bar"],
      dishes: [
        ["beef tartare", "egg yolk and toast"],
        ["tomato bruschetta", "basil, olive oil"],
        ["soup of the day", "sold out for today"],
      ],
      stop: "sold out",
      bookings: "3 bookings",
      floor: "floor plan · today",
      reserved: "table for 7:30 pm ✓",
      orders: "orders",
      table: "table",
      order: "tartare, bruschetta",
      served: "served",
      people: [
        ["Anna", "waiter"],
        ["Igor", "manager"],
      ],
      online: "online",
    },
    topics: {
      title: "everything for the floor, the kitchen and the manager",
      items: ["QR menu", "reservations", "floor plan", "orders and stop list", "team roles"],
    },
  },
  services: {
    label: "01 — features",
    title: ["what Pocket", "can do"],
    aside: "three tools that cover the everyday work of the floor, the kitchen and the manager",
    menu: {
      title: ["Menu", "& orders"],
      text: "guests open your menu with a QR code in Pocket Dish, while you update dishes, prices and sold-out items in a couple of clicks",
    },
    booking: { title: ["Reservations"], text: "tables, times and floor occupancy on one screen" },
    team: {
      title: ["Team", "workflow"],
      text: "roles and access for the floor and kitchen in Pocket Vendor",
    },
  },
  vendor: {
    label: "02 — Pocket Vendor",
    title: ["the control panel", "for your restaurant"],
    aside:
      "menu, orders and floor plan in one dashboard. Guests see every change on your restaurant page in Pocket Dish right away.",
    cta: "open dashboard",
    vendorAlt: "Example of the Pocket Vendor menu screen",
    dishAlt: "Example of a restaurant page in Pocket Dish",
    menu: { title: "menu", text: "dishes, categories and sold-out items" },
    orders: { title: "orders", text: "the whole flow at a glance" },
    team: { title: "team", text: "staff, roles and a shared rhythm" },
  },
  steps: {
    label: "03 — get started",
    title: ["three steps", "to your first guest"],
    lead: "leave your contacts and we’ll help you launch the pilot at your restaurant",
    cta: "leave a request",
    items: [
      ["request a pilot", "we’ll get in touch, answer questions and open Pocket Vendor for you"],
      [
        "upload the menu, arrange tables and invite your team",
        "each team member only sees what they need",
      ],
      [
        "print the QR code and welcome guests",
        "your menu and reservations go live in Pocket Dish instantly",
      ],
    ],
  },
  duo: {
    label: "04 — for guests and team",
    title: ["easy for guests,", "clear for the team"],
    dishText:
      "your restaurant page, menu and table booking. Opens from a link or QR code right in the browser — no apps needed",
    dishCta: "try Pocket Dish",
    teamTitle: "your whole team in one workspace",
    teamText: "invite staff to Pocket Vendor and give everyone the right role",
    teamCta: "try it with your team",
  },
  faq: {
    label: "05 — FAQ",
    title: ["the essentials,", "in short"],
    cardTitle: "still have questions? write to us and we’ll get in touch",
    cardCta: "leave your contacts",
    items: [
      [
        "do guests need to download an app?",
        "No. Pocket Dish opens in the browser from a link or QR code. Guests can browse the menu and place an order.",
      ],
      [
        "can I update the menu myself?",
        "Yes. In Pocket Vendor you can add and edit dishes, categories and prices, and mark items as available or sold out.",
      ],
      [
        "how do I add staff?",
        "Invite people in the team section of Pocket Vendor and assign roles. Everyone gets access to the tools they need.",
      ],
      [
        "is Pocket a good fit for a small café?",
        "Yes. Start with just a QR menu and add reservations and team features later, when you need them.",
      ],
      [
        "how long does setup take?",
        "One evening is usually enough: once we open access, upload your menu and print QR codes for your tables.",
      ],
    ],
  },
  callback: {
    label: "06 — pilot",
    title: ["try Pocket", "at your", "restaurant"],
    text: "leave your contacts: we’ll tell you about the pilot and help you get set up",
    list: ["QR menu", "table reservations", "team roles"],
  },
  form: {
    intent: "What are you interested in?",
    pilot: "Try the pilot",
    contactMe: "Contact me",
    name: "Name",
    channel: "How should we contact you?",
    contact: {
      telegram: "Telegram username or number",
      whatsapp: "WhatsApp number",
      email: "Email",
    },
    venue: "Restaurant",
    wishes: "What would you like to try?",
    message: "Message",
    consent: "I agree to my data being used to contact me",
    submitPilot: "Try the pilot",
    submitContact: "Send",
    sending: "Sending…",
    doneTitle: "Thank you, request sent",
    donePilot: "We’ll get in touch to talk about the pilot.",
    doneContact: "We’ll get in touch using the contact you left.",
    again: "Send another",
    errors: {
      name: "Enter your name",
      contact: {
        telegram: "Enter a username or a number with country code",
        whatsapp: "Enter a number with country code, e.g. +421…",
        email: "Enter a valid email",
      },
      consent: "We need your consent to contact you",
      limit: "Too many requests. Please try again later.",
      send: "Could not send. Check your connection and try again.",
    },
  },
  footer: { text: ["Pocket Vendor and Pocket Dish —", "tools for restaurants and their guests."] },
};

const ua: LandingCopy = {
  meta: {
    title: "Pocket — сервіси для вашого ресторану",
    description:
      "Меню за QR-кодом, замовлення, бронювання та команда. Розвивайте ресторан із Pocket Vendor і Pocket Dish.",
  },
  skip: "До вмісту",
  homeLabel: "Pocket — головна",
  topLabel: "Pocket — нагору",
  navLabel: "Основна навігація",
  footerNavLabel: "Посилання в підвалі",
  menuOpen: "Відкрити меню",
  menuClose: "Закрити меню",
  languageLabel: "Мова",
  nav: {
    services: "сервіси",
    vendor: "Pocket Vendor",
    steps: "як почати",
    dish: "Pocket Dish",
    faq: "питання",
  },
  account: "особистий кабінет",
  connect: "протестувати пілот",
  start: "залишити заявку",
  more: "докладніше",
  hero: {
    badge: "для ресторанів, кафе та барів",
    title: ["ваш ресторан", "працює як годинник"],
    text: "меню за QR-кодом, бронювання, план зали та команда — в одному Pocket, без зайвих таблиць і чатів",
    cta: "протестувати пілот",
    more: "подивитися, що всередині",
    scene: {
      forGuests: "Pocket Dish — для гостей",
      forTeam: "Pocket Vendor — для команди",
      booking: "бронь столика",
      bookingFor: "п’ятниця · 4 гості",
      book: "забронювати",
      byQr: "відкрито за QR · стіл 4",
      venue: "кафе «Сезони»",
      menu: "меню",
      categories: ["закуски", "гаряче", "десерти", "бар"],
      dishes: [
        ["тартар з яловичини", "з жовтком і тостом"],
        ["брускета з томатами", "базилік, оливкова олія"],
        ["суп дня", "закінчився на сьогодні"],
      ],
      stop: "стоп",
      bookings: "3 броні",
      floor: "план зали · сьогодні",
      reserved: "столик на 19:30 ✓",
      orders: "замовлення",
      table: "стіл",
      order: "тартар, брускета",
      served: "подано",
      people: [
        ["Анна", "офіціант"],
        ["Ігор", "менеджер"],
      ],
      online: "онлайн",
    },
    topics: {
      title: "усе для зали, кухні та керівника",
      items: ["QR-меню", "бронювання", "план зали", "замовлення та стоп-лист", "ролі команди"],
    },
  },
  services: {
    label: "01 — сервіси",
    title: ["що вміє", "Pocket"],
    aside: "три інструменти, які закривають щоденні завдання залу, кухні та керівника",
    menu: {
      title: ["Меню", "і замовлення"],
      text: "гості відкривають меню за QR-кодом у Pocket Dish, а ви змінюєте страви, ціни та стоп-лист за кілька кліків",
    },
    booking: { title: ["Бронювання"], text: "столи, час і завантаженість залу — на одному екрані" },
    team: {
      title: ["Робота", "команди"],
      text: "ролі та доступи для залу й кухні в Pocket Vendor",
    },
  },
  vendor: {
    label: "02 — Pocket Vendor",
    title: ["пульт керування", "вашим рестораном"],
    aside:
      "меню, замовлення та план залу — в одному кабінеті. Гості одразу бачать зміни на сторінці ресторану в Pocket Dish.",
    cta: "відкрити кабінет",
    vendorAlt: "Приклад екрана меню Pocket Vendor",
    dishAlt: "Приклад сторінки ресторану в Pocket Dish",
    menu: { title: "меню", text: "страви, категорії та стоп-лист" },
    orders: { title: "замовлення", text: "увесь потік — перед очима" },
    team: { title: "команда", text: "співробітники, ролі та спільний ритм" },
  },
  steps: {
    label: "03 — як почати",
    title: ["три кроки", "до першого гостя"],
    lead: "залиште контакти, і ми допоможемо запустити пілот у вашому ресторані",
    cta: "залишити заявку",
    items: [
      [
        "залиште заявку на пілот",
        "зв’яжемося, відповімо на питання й відкриємо доступ до Pocket Vendor",
      ],
      [
        "завантажте меню, розставте столи та запросіть команду",
        "кожен співробітник отримає доступ лише до своїх завдань",
      ],
      [
        "роздрукуйте QR-код і зустрічайте гостей",
        "меню та бронювання одразу стануть доступні в Pocket Dish",
      ],
    ],
  },
  duo: {
    label: "04 — гостям і команді",
    title: ["зручно гостям,", "зрозуміло команді"],
    dishText:
      "сторінка ресторану, меню та бронювання столика. Відкривається за посиланням або QR-кодом — просто в браузері, без застосунків",
    dishCta: "спробувати Pocket Dish",
    teamTitle: "уся команда в одному просторі",
    teamText: "запрошуйте співробітників у Pocket Vendor і призначайте кожному свою роль",
    teamCta: "спробувати з командою",
  },
  faq: {
    label: "05 — питання",
    title: ["коротко", "про головне"],
    cardTitle: "залишилися питання? напишіть нам, і ми зв’яжемося з вами",
    cardCta: "залишити контакти",
    items: [
      [
        "чи потрібно гостям завантажувати застосунок?",
        "Ні. Pocket Dish відкривається в браузері за посиланням або QR-кодом. Гості можуть переглянути меню та перейти до замовлення.",
      ],
      [
        "чи можна оновлювати меню самостійно?",
        "Так. У Pocket Vendor можна додавати й редагувати страви, категорії та ціни, а також змінювати доступність позицій.",
      ],
      [
        "як додати співробітників?",
        "Запросіть співробітників у розділі команди Pocket Vendor і призначте ролі. Кожен учасник отримає доступ до потрібних йому інструментів.",
      ],
      [
        "чи підійде Pocket невеликому кафе?",
        "Так. Можна почати лише з меню за QR-кодом, а бронювання та команду підключити пізніше, коли знадобляться.",
      ],
      [
        "скільки часу займає підключення?",
        "Зазвичай вистачає одного вечора: після заявки ми відкриємо доступ, залишиться завантажити меню та роздрукувати QR-коди для столів.",
      ],
    ],
  },
  callback: {
    label: "06 — пілот",
    title: ["протестуйте", "Pocket у своєму", "ресторані"],
    text: "залиште контакти: розповімо про пілот і допоможемо з підключенням",
    list: ["меню за QR-кодом", "бронювання столів", "ролі для команди"],
  },
  form: {
    intent: "Що вас цікавить?",
    pilot: "Тест пілота",
    contactMe: "Зв’язатися зі мною",
    name: "Ім’я",
    channel: "Як із вами зв’язатися?",
    contact: {
      telegram: "Telegram: ім’я або номер",
      whatsapp: "Номер WhatsApp",
      email: "E-mail",
    },
    venue: "Ресторан",
    wishes: "Що хочете протестувати",
    message: "Повідомлення",
    consent: "Згоден на обробку даних, щоб зі мною зв’язалися",
    submitPilot: "Хочу протестувати",
    submitContact: "Надіслати",
    sending: "Надсилаємо…",
    doneTitle: "Дякуємо, заявку надіслано",
    donePilot: "Зв’яжемося з вами, щоб обговорити пілот.",
    doneContact: "Напишемо вам за вказаним контактом.",
    again: "Надіслати ще одну",
    errors: {
      name: "Вкажіть ім’я",
      contact: {
        telegram: "Вкажіть ім’я користувача або номер із кодом країни",
        whatsapp: "Вкажіть номер із кодом країни, наприклад +421…",
        email: "Вкажіть коректний e-mail",
      },
      consent: "Потрібна згода, щоб ми могли зв’язатися",
      limit: "Забагато заявок. Спробуйте пізніше.",
      send: "Не вдалося надіслати. Перевірте зв’язок і спробуйте ще раз.",
    },
  },
  footer: { text: ["Pocket Vendor і Pocket Dish —", "інструменти для ресторану та його гостей."] },
};

const sk: LandingCopy = {
  meta: {
    title: "Pocket — nástroje pre vašu reštauráciu",
    description:
      "Menu cez QR kód, objednávky, rezervácie a tím na jednom mieste. Rozvíjajte reštauráciu s Pocket Vendor a Pocket Dish.",
  },
  skip: "Prejsť na obsah",
  homeLabel: "Pocket — domov",
  topLabel: "Pocket — hore",
  navLabel: "Hlavná navigácia",
  footerNavLabel: "Odkazy v pätičke",
  menuOpen: "Otvoriť menu",
  menuClose: "Zavrieť menu",
  languageLabel: "Jazyk",
  nav: {
    services: "služby",
    vendor: "Pocket Vendor",
    steps: "ako začať",
    dish: "Pocket Dish",
    faq: "otázky",
  },
  account: "prihlásiť sa",
  connect: "vyskúšať pilot",
  start: "nechať kontakt",
  more: "viac",
  hero: {
    badge: "pre reštaurácie, kaviarne a bary",
    title: ["vaša reštaurácia", "funguje ako hodinky"],
    text: "menu cez QR kód, rezervácie, plán sály a tím — v jednom Pockete, bez zbytočných tabuliek a chatov",
    cta: "vyskúšať pilot",
    more: "pozrieť, čo je vo vnútri",
    scene: {
      forGuests: "Pocket Dish — pre hostí",
      forTeam: "Pocket Vendor — pre tím",
      booking: "rezervácia stola",
      bookingFor: "piatok · 4 hostia",
      book: "rezervovať",
      byQr: "otvorené cez QR · stôl 4",
      venue: "kaviareň Sezóny",
      menu: "menu",
      categories: ["predjedlá", "hlavné", "dezerty", "bar"],
      dishes: [
        ["hovädzí tatarák", "so žĺtkom a toastom"],
        ["bruschetta s paradajkami", "bazalka, olivový olej"],
        ["polievka dňa", "na dnes vypredaná"],
      ],
      stop: "vypredané",
      bookings: "3 rezervácie",
      floor: "plán sály · dnes",
      reserved: "stôl na 19:30 ✓",
      orders: "objednávky",
      table: "stôl",
      order: "tatarák, bruschetta",
      served: "podané",
      people: [
        ["Anna", "čašník"],
        ["Igor", "manažér"],
      ],
      online: "online",
    },
    topics: {
      title: "všetko pre sálu, kuchyňu a manažéra",
      items: ["QR menu", "rezervácie", "plán sály", "objednávky a stop list", "roly tímu"],
    },
  },
  services: {
    label: "01 — služby",
    title: ["čo dokáže", "Pocket"],
    aside: "tri nástroje, ktoré pokryjú každodennú prácu sály, kuchyne aj manažéra",
    menu: {
      title: ["Menu", "a objednávky"],
      text: "hostia otvoria menu cez QR kód v Pocket Dish a vy meníte jedlá, ceny a vypredané položky na pár kliknutí",
    },
    booking: { title: ["Rezervácie"], text: "stoly, časy a obsadenosť sály na jednej obrazovke" },
    team: { title: ["Práca", "tímu"], text: "roly a prístupy pre sálu a kuchyňu v Pocket Vendor" },
  },
  vendor: {
    label: "02 — Pocket Vendor",
    title: ["ovládací panel", "vašej reštaurácie"],
    aside:
      "menu, objednávky a plán sály v jednom rozhraní. Hostia hneď vidia zmeny na stránke reštaurácie v Pocket Dish.",
    cta: "otvoriť rozhranie",
    vendorAlt: "Ukážka obrazovky menu v Pocket Vendor",
    dishAlt: "Ukážka stránky reštaurácie v Pocket Dish",
    menu: { title: "menu", text: "jedlá, kategórie a vypredané položky" },
    orders: { title: "objednávky", text: "celý tok pred očami" },
    team: { title: "tím", text: "zamestnanci, roly a spoločný rytmus" },
  },
  steps: {
    label: "03 — ako začať",
    title: ["tri kroky", "k prvému hosťovi"],
    lead: "nechajte nám kontakt a pomôžeme vám spustiť pilot vo vašej reštaurácii",
    cta: "nechať kontakt",
    items: [
      ["požiadajte o pilot", "ozveme sa, odpovieme na otázky a otvoríme vám Pocket Vendor"],
      [
        "nahrajte menu, rozmiestnite stoly a pozvite tím",
        "každý zamestnanec uvidí len svoje úlohy",
      ],
      ["vytlačte QR kód a privítajte hostí", "menu a rezervácie budú hneď dostupné v Pocket Dish"],
    ],
  },
  duo: {
    label: "04 — pre hostí a tím",
    title: ["pohodlné pre hostí,", "jasné pre tím"],
    dishText:
      "stránka reštaurácie, menu a rezervácia stola. Otvára sa cez odkaz alebo QR kód priamo v prehliadači — bez aplikácií",
    dishCta: "vyskúšať Pocket Dish",
    teamTitle: "celý tím v jednom priestore",
    teamText: "pozvite zamestnancov do Pocket Vendor a každému priraďte jeho rolu",
    teamCta: "vyskúšať s tímom",
  },
  faq: {
    label: "05 — otázky",
    title: ["stručne", "o hlavnom"],
    cardTitle: "máte ešte otázky? napíšte nám a ozveme sa vám",
    cardCta: "nechať kontakt",
    items: [
      [
        "musia si hostia stiahnuť aplikáciu?",
        "Nie. Pocket Dish sa otvára v prehliadači cez odkaz alebo QR kód. Hostia si môžu pozrieť menu a objednať.",
      ],
      [
        "môžem menu upravovať sám?",
        "Áno. V Pocket Vendor môžete pridávať a upravovať jedlá, kategórie a ceny a meniť dostupnosť položiek.",
      ],
      [
        "ako pridám zamestnancov?",
        "Pozvite ich v sekcii tímu v Pocket Vendor a priraďte im roly. Každý dostane prístup k nástrojom, ktoré potrebuje.",
      ],
      [
        "hodí sa Pocket aj pre malú kaviareň?",
        "Áno. Môžete začať len s menu cez QR kód a rezervácie či tím pridať neskôr, keď ich budete potrebovať.",
      ],
      [
        "ako dlho trvá nastavenie?",
        "Zvyčajne stačí jeden večer: po otvorení prístupu nahrajte menu a vytlačte QR kódy na stoly.",
      ],
    ],
  },
  callback: {
    label: "06 — pilot",
    title: ["vyskúšajte", "Pocket vo svojej", "reštaurácii"],
    text: "nechajte nám kontakt: povieme vám o pilote a pomôžeme s nastavením",
    list: ["menu cez QR kód", "rezervácie stolov", "roly pre tím"],
  },
  form: {
    intent: "O čo máte záujem?",
    pilot: "Vyskúšať pilot",
    contactMe: "Kontaktujte ma",
    name: "Meno",
    channel: "Ako vás máme kontaktovať?",
    contact: {
      telegram: "Telegram: meno alebo číslo",
      whatsapp: "Číslo WhatsApp",
      email: "E-mail",
    },
    venue: "Reštaurácia",
    wishes: "Čo chcete vyskúšať",
    message: "Správa",
    consent: "Súhlasím so spracovaním údajov, aby ste ma mohli kontaktovať",
    submitPilot: "Chcem vyskúšať",
    submitContact: "Odoslať",
    sending: "Odosiela sa…",
    doneTitle: "Ďakujeme, žiadosť je odoslaná",
    donePilot: "Ozveme sa vám a preberieme pilot.",
    doneContact: "Ozveme sa vám na uvedený kontakt.",
    again: "Odoslať ďalšiu",
    errors: {
      name: "Zadajte meno",
      contact: {
        telegram: "Zadajte používateľské meno alebo číslo s predvoľbou krajiny",
        whatsapp: "Zadajte číslo s predvoľbou krajiny, napr. +421…",
        email: "Zadajte platný e-mail",
      },
      consent: "Potrebujeme súhlas, aby sme vás mohli kontaktovať",
      limit: "Príliš veľa žiadostí. Skúste to neskôr.",
      send: "Nepodarilo sa odoslať. Skontrolujte pripojenie a skúste znova.",
    },
  },
  footer: { text: ["Pocket Vendor a Pocket Dish —", "nástroje pre reštaurácie a ich hostí."] },
};

export const landingCopy: Record<Locale, LandingCopy> = { ru, en, ua, sk };

/** Russian lives at the site root; other languages at /{locale}/welcome. */
export const landingPath = (locale: Locale) => (locale === "ru" ? "/" : `/${locale}/welcome`);
