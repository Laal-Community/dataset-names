/*
 * تنظیمات اختصاصی هر دیتاست.
 * هنگام استفاده از این قالب، فقط همین فایل را برای نام، توضیحات،
 * مخزن، مسیر API و ظاهر پروژه تنظیم کنید.
 */
window.DATASET_CONFIG = {
  id: "project-name",
  title: "نمونه مجموعه‌داده",
  description: "این یک دیتاست آزمایشی است که برای نمایش امکانات قالب ساخته شده است. اطلاعات و رکوردها را با داده‌های واقعی پروژه خود جایگزین کنید.",
  repository: "https://github.com/Laal-Community/dataset-template",
  publicBaseUrl: "https://laal-community.github.io",
  manifestUrl: "./api/manifest.json",
  dataUrl: "./api/ProjectName",
  recordsKey: "records",
  pageSize: 4,
  locale: "fa",
  direction: "rtl",
  theme: {
    background: "#f3eee5",
    surface: "#ffffff",
    ink: "#242821",
    muted: "#77796f",
    accent: "#713c42",
    accentSoft: "#efe3e2",
    line: "#ded5c8",
    code: "#292522"
  },
  fields: {
    id: { label: "شناسه", visible: true },
    name: { label: "نام", visible: true },
    category: { label: "دسته‌بندی", visible: true },
    description: { label: "توضیحات", visible: true },
    status: { label: "وضعیت", visible: true },
    updatedAt: { label: "آخرین به‌روزرسانی", visible: true }
  }
};
