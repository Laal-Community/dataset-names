/*
 * Interface languages for Laal Community dataset pages: Dari (fa), Pashto (ps) and English (en).
 * Page text is written in Dari in index.html; this file swaps it for the chosen language.
 * Dataset title, description and field labels per language live in config.js under `i18n`.
 */
(() => {
  "use strict";
  const LANGS = {
    fa: { name: "دری", dir: "rtl", html: "fa-AF", num: "fa-IR" },
    ps: { name: "پښتو", dir: "rtl", html: "ps", num: "ps-AF" },
    en: { name: "EN", dir: "ltr", html: "en", num: "en-US" }
  };
  // Keyed by the Dari text; {n}, {a}, {b} and {d} are filled in at runtime.
  const STRINGS = {
    "لوگوی لعل کامیونیتی": { ps: "د لعل کمیونټي لوګو", en: "Laal Community logo" },
    "مشاهده مخزن": { ps: "زېرمتون وګورئ", en: "View repository" },
    "در حال بارگذاری…": { ps: "د پورته کېدو په حال کې…", en: "Loading…" },
    "دسترسی مستقیم به داده‌ها": { ps: "معلوماتو ته مستقیم لاسرسی", en: "Direct data access" },
    "کاپی لینک": { ps: "لینک کاپي کړئ", en: "Copy link" },
    "دریافت مستقیم داده‌ها": { ps: "معلومات مستقیم ترلاسه کړئ", en: "Get the data directly" },
    "راهنمای استفاده": { ps: "د کارونې لارښود", en: "Usage guide" },
    "این API کاملاً ایستا است؛ بدون کلید API، سرور اختصاصی یا محدودیت درخواست سمت بک‌اند.": {
      ps: "دا API بشپړ ثابت دی؛ د API کلي، ځانګړي سرور یا د بک‌اېنډ د غوښتنو محدودیت پکې نشته.",
      en: "This API is fully static: no API key, no dedicated server and no backend rate limits."
    },
    "کاوش و دریافت اطلاعات": { ps: "لټون او د معلوماتو ترلاسه کول", en: "Explore and export" },
    "جستجو در اطلاعات…": { ps: "په معلوماتو کې لټون…", en: "Search the data…" },
    "تنظیم فیلدها": { ps: "د فیلډونو تنظیم", en: "Fields" },
    "دریافت اطلاعات ↓": { ps: "معلومات ترلاسه کړئ ↓", en: "Download ↓" },
    "فیلدهای خروجی": { ps: "د وتنې فیلډونه", en: "Export fields" },
    "فیلدها را حذف یا نام نمایشی‌شان را تغییر دهید.": { ps: "فیلډونه لرې کړئ یا یې ښکاره نوم بدل کړئ.", en: "Remove fields or change how they are named." },
    "بازنشانی": { ps: "بېرته تنظیم", en: "Reset" },
    "اعمال تغییرات": { ps: "بدلونونه پلي کړئ", en: "Apply" },
    "موردی مطابق جستجوی شما پیدا نشد.": { ps: "ستاسو د لټون سره سم څه ونه موندل شول.", en: "Nothing matches your search." },
    "صفحه قبلی": { ps: "مخکنۍ پاڼه", en: "Previous" },
    "صفحه بعدی": { ps: "بله پاڼه", en: "Next" },
    "بستن": { ps: "بندول", en: "Close" },
    "دریافت اطلاعات": { ps: "د معلوماتو ترلاسه کول", en: "Download data" },
    "فرمت فایل را انتخاب کنید. تمام رکوردهای دیتاست با فیلدهای انتخاب‌شده دریافت می‌شوند.": {
      ps: "د فایل بڼه وټاکئ. د ډېټاسېټ ټول ریکارډونه د ټاکل شویو فیلډونو سره ترلاسه کېږي.",
      en: "Choose a file format. Every record in the dataset is exported with the selected fields."
    },
    "فرمت فایل": { ps: "د فایل بڼه", en: "File format" },
    "فرمت خروجی": { ps: "د وتنې بڼه", en: "Export format" },
    "انصراف": { ps: "لغوه", en: "Cancel" },
    "ذخیره فایل": { ps: "فایل خوندي کړئ", en: "Save file" },
    "راهنمای برنامه‌نویسان": { ps: "د پروګرام جوړوونکو لارښود", en: "Developer guide" },
    "زبان برنامه‌نویسی": { ps: "د پروګرام‌نویسۍ ژبه", en: "Programming language" },
    "انتخاب زبان برنامه‌نویسی": { ps: "د پروګرام‌نویسۍ ژبه وټاکئ", en: "Choose a programming language" },
    "نمونه درخواست به API عمومی": { ps: "عام API ته د غوښتنې بېلګه", en: "Sample request to the public API" },
    "کاپی کد": { ps: "کوډ کاپي کړئ", en: "Copy code" },
    "حمایت از پروژه": { ps: "د پروژې ملاتړ", en: "Support the project" },
    "این دیتاست به کارت آمد؟": { ps: "دا ډېټاسېټ دې په کار شو؟", en: "Found this dataset useful?" },
    "با یک ستاره در گیت‌هاب از ساخت داده‌های آزاد لعل کامیونیتی حمایت کن.": {
      ps: "په ګیټ‌هب کې د یوه ستوري په ورکولو سره د لعل کمیونټي د خلاصو معلوماتو ملاتړ وکړه.",
      en: "Star it on GitHub to support Laal Community's open data."
    },
    "⭐ ستاره در گیت‌هاب": { ps: "⭐ په ګیټ‌هب کې ستوری", en: "⭐ Star on GitHub" },
    "منبع و مشارکت": { ps: "سرچینه او ونډه", en: "Source and contributing" },
    "زبان صفحه": { ps: "د پاڼې ژبه", en: "Page language" },
    "نام نمایشی": { ps: "ښکاره نوم", en: "Display name" },
    "{n} نتیجه در صفحه فعلی": { ps: "په اوسنۍ پاڼه کې {n} پایلې", en: "{n} results on this page" },
    "{n} رکورد در این صفحه": { ps: "په دې پاڼه کې {n} ریکارډونه", en: "{n} records on this page" },
    "مجموع {n} رکورد": { ps: "ټول {n} ریکارډونه", en: "{n} records in total" },
    "{a} از {b}": { ps: "{a} له {b}", en: "{a} of {b}" },
    "{n} رکورد": { ps: "{n} ریکارډونه", en: "{n} records" },
    "به‌روزرسانی: {d}": { ps: "تازه شوی: {d}", en: "Updated: {d}" },
    "نامشخص": { ps: "نامعلوم", en: "unknown" },
    "کاپی شد": { ps: "کاپي شو", en: "Copied" },
    "کاپی خودکار در این مرورگر ممکن نیست": { ps: "په دې براوزر کې اتومات کاپي نه کېږي", en: "Automatic copy isn't available in this browser" },
    "در حال آماده‌سازی…": { ps: "د چمتو کېدو په حال کې…", en: "Preparing…" },
    "{n} رکورد دریافت شد": { ps: "{n} ریکارډونه ترلاسه شول", en: "{n} records downloaded" },
    "ساخت فایل ناموفق بود": { ps: "فایل جوړ نه شو", en: "Couldn't create the file" },
    "بارگذاری این صفحه ناموفق بود": { ps: "دا پاڼه پورته نه شوه", en: "Couldn't load this page" },
    "تغییرات فیلدها اعمال شد": { ps: "د فیلډونو بدلونونه پلي شول", en: "Field changes applied" },
    "بارگذاری دیتاست ناموفق بود": { ps: "ډېټاسېټ پورته نه شو", en: "Couldn't load the dataset" },
    "آدرس فایل داده و تنظیمات config.js را بررسی کنید.": { ps: "د معلوماتو د فایل پته او د config.js تنظیمات وګورئ.", en: "Check the data file path and the settings in config.js." }
  };
  const KEY = "laal-ui-lang";
  const fromUrl = new URLSearchParams(location.search).get("lang");
  let stored = null;
  try { stored = localStorage.getItem(KEY); } catch (_) {}
  let lang = LANGS[fromUrl] ? fromUrl : LANGS[stored] ? stored : "fa";

  const t = (fa, vars = {}) => {
    const text = lang === "fa" ? fa : (STRINGS[fa] && STRINGS[fa][lang]) || fa;
    return text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  };
  const num = (n) => Number(n || 0).toLocaleString(LANGS[lang].num);

  // Remember the Dari original of every translatable text node and attribute once.
  const textNodes = [];
  const attrNodes = [];
  const collect = () => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const raw = node.nodeValue, trimmed = raw.trim();
      if (trimmed && STRINGS[trimmed] && !node.parentElement.closest("[data-i18n-skip]")) {
        textNodes.push({ node, fa: trimmed, before: raw.slice(0, raw.indexOf(trimmed)), after: raw.slice(raw.indexOf(trimmed) + trimmed.length) });
      }
    }
    document.querySelectorAll("[placeholder],[aria-label],[alt]").forEach((el) => {
      ["placeholder", "aria-label", "alt"].forEach((attr) => {
        const value = el.getAttribute(attr);
        if (value && STRINGS[value]) attrNodes.push({ el, attr, fa: value });
      });
    });
  };
  const apply = () => {
    const meta = LANGS[lang];
    document.documentElement.lang = meta.html;
    document.documentElement.dir = meta.dir;
    textNodes.forEach((item) => { item.node.nodeValue = item.before + t(item.fa) + item.after; });
    attrNodes.forEach((item) => item.el.setAttribute(item.attr, t(item.fa)));
    document.querySelectorAll("[data-ui-lang]").forEach((b) => {
      const active = b.dataset.uiLang === lang;
      b.classList.toggle("active", active);
      b.setAttribute("aria-pressed", String(active));
    });
  };
  const set = (next) => {
    if (!LANGS[next] || next === lang) return;
    lang = next;
    try { localStorage.setItem(KEY, lang); } catch (_) {}
    apply();
    document.dispatchEvent(new CustomEvent("laal:lang", { detail: { lang } }));
  };
  const init = () => {
    collect();
    apply();
    document.querySelectorAll("[data-ui-lang]").forEach((b) => b.addEventListener("click", () => set(b.dataset.uiLang)));
  };
  window.LAAL_I18N = { t, num, set, init, get lang() { return lang; }, get dir() { return LANGS[lang].dir; } };
})();
