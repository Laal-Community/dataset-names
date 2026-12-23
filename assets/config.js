/*
 * تنظیمات اختصاصی هر دیتاست.
 * هنگام استفاده از این قالب، فقط همین فایل را برای نام، توضیحات،
 * مخزن، مسیر API و ظاهر پروژه تنظیم کنید.
 */
window.DATASET_CONFIG = {
  id: "names",
  title: "نام‌های اشخاص",
  description: "یک API عمومی و رایگان از نام‌های اشخاص با نوشتن دری، پشتو و لاتین، همراه با نوع نام، جنس، شکل‌های دیگر لاتین و منبع هر مورد",
  repository: "https://github.com/Laal-Community/dataset-names",
  publicBaseUrl: "https://laal-community.github.io",
  manifestUrl: "./api/manifest.json",
  dataUrl: "./api/names",
  recordsKey: "names",
  pageSize: 25,
  locale: "fa",
  direction: "rtl",
  theme: {
    background: "#f9eef3",
    surface: "#ffffff",
    ink: "#2a1520",
    muted: "#7c6470",
    accent: "#b0306a",
    accentSoft: "#f6dde8",
    line: "#ead3dd",
    code: "#26141d"
  },
  fields: {
    id: { label: "شناسه", visible: true },
    dari: { label: "دری", visible: true },
    pashto: { label: "پښتو", visible: true },
    latin: { label: "لاتین", visible: true },
    latinVariants: { label: "شکل‌های دیگر لاتین", visible: true },
    type: { label: "نوع (کد)", visible: false },
    typeFa: { label: "نوع", visible: true },
    gender: { label: "جنس (کد)", visible: false },
    genderFa: { label: "جنس", visible: true },
    attestations: { label: "شمار شاهد", visible: false },
    status: { label: "وضعیت", visible: false },
    sources: { label: "منابع", visible: false },
    wikidata: { label: "نمونه در ویکی‌داده", visible: false }
  }
};
