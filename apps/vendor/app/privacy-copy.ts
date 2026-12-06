import type { Locale } from "@pocket/features/pocket/locales";

// DRAFT, not reviewed by a lawyer. Fill in `details` and have the text reviewed before the public
// launch; until every detail is filled in, the page marks itself as a draft and stays out of search.
export const privacyDetails: Record<PrivacyDetail, string> = {
  company: "",
  address: "",
  email: "",
  retention: "",
  hosting: "",
};
export type PrivacyDetail = "company" | "address" | "email" | "retention" | "hosting";
export const privacyIsDraft = Object.values(privacyDetails).some((value) => !value);
export const privacyPath = (locale: Locale) => `/${locale}/privacy`;

type PrivacyCopy = {
  title: string;
  draft: string;
  back: string;
  // Names of the details still missing, shown in their place.
  missing: Record<PrivacyDetail, string>;
  intro: string;
  sections: Array<{ title: string; text: string[] }>;
};

export const privacyCopy: Record<Locale, PrivacyCopy> = {
  ru: {
    title: "Конфиденциальность",
    draft: "Черновик. Текст ещё не утверждён.",
    back: "На главную",
    missing: {
      company: "название компании",
      address: "адрес",
      email: "e-mail для запросов",
      retention: "срок хранения",
      hosting: "хостинг-провайдер",
    },
    intro:
      "Здесь описано, что происходит с данными, которые вы оставляете в форме заявки на сайте Pocket.",
    sections: [
      {
        title: "Кто отвечает за данные",
        text: ["{company}, {address}. По вопросам о данных пишите на {email}."],
      },
      {
        title: "Какие данные мы получаем",
        text: [
          "Имя и контакт: Telegram, WhatsApp или e-mail. По желанию — название ресторана и сообщение.",
          "Что вас интересует, язык страницы, время заявки и вашего согласия.",
          "Для защиты от спама — необратимый хеш IP-адреса и контакта. Сам IP-адрес вместе с заявкой не сохраняется.",
        ],
      },
      {
        title: "Зачем и на каком основании",
        text: [
          "Чтобы связаться с вами по поводу пилота или вашего вопроса. Основание — ваше согласие (ст. 6 (1) (a) GDPR).",
          "Чтобы ограничивать спам. Основание — наш законный интерес в защите формы (ст. 6 (1) (f) GDPR).",
          "Без имени и контакта мы не сможем вам ответить. Решений, принимаемых автоматически, и рекламных рассылок нет.",
        ],
      },
      {
        title: "Кому передаются данные",
        text: [
          "Заявка хранится у провайдера {hosting}; имя, контакт, ресторан и сообщение зашифрованы.",
          "Имя, контакт, тип заявки и язык страницы приходят нашей команде сообщением в Telegram. Заявка целиком может прийти и на нашу почту.",
          "Если вы выбрали Telegram, WhatsApp или e-mail, ответ идёт через этот сервис по его правилам.",
          "Telegram и WhatsApp могут обрабатывать данные за пределами Европейской экономической зоны.",
        ],
      },
      {
        title: "Сколько храним",
        text: ["{retention}. Затем удаляем заявку и сообщения о ней. Раньше — если вы попросите."],
      },
      {
        title: "Ваши права",
        text: [
          "Вы можете получить копию данных, исправить, удалить или перенести их, ограничить обработку и возразить против неё.",
          "Согласие можно отозвать в любой момент: напишите на {email}. Это не влияет на обработку до отзыва.",
          "Вы можете подать жалобу в орган по защите данных вашей страны.",
        ],
      },
    ],
  },
  en: {
    title: "Privacy",
    draft: "Draft. This text has not been approved yet.",
    back: "Back to the main page",
    missing: {
      company: "company name",
      address: "address",
      email: "email for requests",
      retention: "storage period",
      hosting: "hosting provider",
    },
    intro:
      "This page explains what happens to the data you leave in the request form on the Pocket website.",
    sections: [
      {
        title: "Who is responsible",
        text: ["{company}, {address}. For questions about your data write to {email}."],
      },
      {
        title: "What we collect",
        text: [
          "Your name and contact: Telegram, WhatsApp or email. Optionally, the restaurant’s name and a message.",
          "What you are interested in, the page language, and the time of the request and of your consent.",
          "To prevent spam, an irreversible hash of your IP address and contact. The IP address itself is not stored with the request.",
        ],
      },
      {
        title: "Why and on what basis",
        text: [
          "To contact you about the pilot or your question. The basis is your consent (Art. 6(1)(a) GDPR).",
          "To limit spam. The basis is our legitimate interest in protecting the form (Art. 6(1)(f) GDPR).",
          "Without a name and a contact we cannot reply. There are no automated decisions and no marketing mailings.",
        ],
      },
      {
        title: "Who receives the data",
        text: [
          "The request is stored with {hosting}; the name, contact, restaurant and message are encrypted.",
          "The name, contact, type of request and page language reach our team as a Telegram message. The full request may also reach our mailbox.",
          "If you chose Telegram, WhatsApp or email, our reply goes through that service under its own rules.",
          "Telegram and WhatsApp may process data outside the European Economic Area.",
        ],
      },
      {
        title: "How long we keep it",
        text: [
          "{retention}. Then we delete the request and the messages about it. Sooner if you ask.",
        ],
      },
      {
        title: "Your rights",
        text: [
          "You can get a copy of your data, have it corrected, deleted or transferred, and restrict or object to its processing.",
          "You can withdraw your consent at any time by writing to {email}. This does not affect processing before the withdrawal.",
          "You can complain to the data protection authority of your country.",
        ],
      },
    ],
  },
  ua: {
    title: "Конфіденційність",
    draft: "Чернетка. Текст ще не затверджено.",
    back: "На головну",
    missing: {
      company: "назва компанії",
      address: "адреса",
      email: "e-mail для запитів",
      retention: "строк зберігання",
      hosting: "хостинг-провайдер",
    },
    intro:
      "Тут описано, що відбувається з даними, які ви залишаєте у формі заявки на сайті Pocket.",
    sections: [
      {
        title: "Хто відповідає за дані",
        text: ["{company}, {address}. З питань про дані пишіть на {email}."],
      },
      {
        title: "Які дані ми отримуємо",
        text: [
          "Ім’я та контакт: Telegram, WhatsApp або e-mail. За бажанням — назва ресторану та повідомлення.",
          "Що вас цікавить, мова сторінки, час заявки та вашої згоди.",
          "Для захисту від спаму — незворотний хеш IP-адреси та контакту. Сама IP-адреса разом із заявкою не зберігається.",
        ],
      },
      {
        title: "Навіщо і на якій підставі",
        text: [
          "Щоб зв’язатися з вами щодо пілота або вашого питання. Підстава — ваша згода (ст. 6 (1) (a) GDPR).",
          "Щоб обмежувати спам. Підстава — наш законний інтерес у захисті форми (ст. 6 (1) (f) GDPR).",
          "Без імені та контакту ми не зможемо вам відповісти. Автоматизованих рішень і рекламних розсилок немає.",
        ],
      },
      {
        title: "Кому передаються дані",
        text: [
          "Заявка зберігається у провайдера {hosting}; ім’я, контакт, ресторан і повідомлення зашифровані.",
          "Ім’я, контакт, тип заявки та мова сторінки надходять нашій команді повідомленням у Telegram. Заявка повністю може надійти й на нашу пошту.",
          "Якщо ви обрали Telegram, WhatsApp або e-mail, відповідь іде через цей сервіс за його правилами.",
          "Telegram і WhatsApp можуть обробляти дані за межами Європейської економічної зони.",
        ],
      },
      {
        title: "Скільки зберігаємо",
        text: [
          "{retention}. Потім видаляємо заявку та повідомлення про неї. Раніше — якщо ви попросите.",
        ],
      },
      {
        title: "Ваші права",
        text: [
          "Ви можете отримати копію даних, виправити, видалити або перенести їх, обмежити обробку та заперечити проти неї.",
          "Згоду можна відкликати будь-коли: напишіть на {email}. Це не впливає на обробку до відкликання.",
          "Ви можете подати скаргу до органу із захисту даних вашої країни.",
        ],
      },
    ],
  },
  sk: {
    title: "Ochrana súkromia",
    draft: "Návrh. Text ešte nebol schválený.",
    back: "Na hlavnú stránku",
    missing: {
      company: "názov spoločnosti",
      address: "adresa",
      email: "e-mail pre žiadosti",
      retention: "doba uchovávania",
      hosting: "poskytovateľ hostingu",
    },
    intro:
      "Táto stránka vysvetľuje, čo sa deje s údajmi, ktoré zanecháte vo formulári na webe Pocket.",
    sections: [
      {
        title: "Kto za údaje zodpovedá",
        text: ["{company}, {address}. S otázkami o údajoch píšte na {email}."],
      },
      {
        title: "Aké údaje získavame",
        text: [
          "Meno a kontakt: Telegram, WhatsApp alebo e-mail. Dobrovoľne aj názov reštaurácie a správu.",
          "O čo máte záujem, jazyk stránky, čas žiadosti a vášho súhlasu.",
          "Na ochranu pred spamom nezvratný haš IP adresy a kontaktu. Samotná IP adresa sa so žiadosťou neukladá.",
        ],
      },
      {
        title: "Prečo a na akom základe",
        text: [
          "Aby sme vás kontaktovali ohľadom pilotu alebo vašej otázky. Základom je váš súhlas (čl. 6 ods. 1 písm. a) GDPR).",
          "Aby sme obmedzili spam. Základom je náš oprávnený záujem na ochrane formulára (čl. 6 ods. 1 písm. f) GDPR).",
          "Bez mena a kontaktu vám nemôžeme odpovedať. Nerobíme automatizované rozhodnutia ani neposielame reklamu.",
        ],
      },
      {
        title: "Komu sa údaje poskytujú",
        text: [
          "Žiadosť je uložená u poskytovateľa {hosting}; meno, kontakt, reštaurácia a správa sú šifrované.",
          "Meno, kontakt, typ žiadosti a jazyk stránky dostane náš tím ako správu v Telegrame. Celá žiadosť môže prísť aj do našej e-mailovej schránky.",
          "Ak ste zvolili Telegram, WhatsApp alebo e-mail, odpoveď ide cez túto službu podľa jej pravidiel.",
          "Telegram a WhatsApp môžu spracúvať údaje mimo Európskeho hospodárskeho priestoru.",
        ],
      },
      {
        title: "Ako dlho ich uchovávame",
        text: ["{retention}. Potom žiadosť aj správy o nej vymažeme. Skôr, ak o to požiadate."],
      },
      {
        title: "Vaše práva",
        text: [
          "Môžete získať kópiu údajov, dať ich opraviť, vymazať alebo preniesť, obmedziť spracúvanie a namietať proti nemu.",
          "Súhlas môžete kedykoľvek odvolať na {email}. Nemá to vplyv na spracúvanie pred odvolaním.",
          "Môžete podať sťažnosť úradu na ochranu osobných údajov vo vašej krajine.",
        ],
      },
    ],
  },
};
