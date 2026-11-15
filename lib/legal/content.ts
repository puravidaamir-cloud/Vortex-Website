import type { AppLocale } from "@/i18n/routing";

/**
 * Legal pages (brief §3: /legal/terms, /legal/privacy, /legal/trademarks).
 * Long-form text lives here rather than in messages/*.json: it is page content,
 * not UI strings. Keep the two languages section-for-section in step.
 *
 * Starting text written for this site's actual data flows. Have counsel review
 * it before launch.
 */
export const LEGAL_DOCS = ["terms", "privacy", "trademarks"] as const;
export type LegalDoc = (typeof LEGAL_DOCS)[number];

export type LegalSection = { title: string; paragraphs: string[] };
export type LegalContent = { title: string; lead: string; sections: LegalSection[] };

/** ISO date the texts were last revised; shown on every legal page. */
export const LEGAL_UPDATED = "2026-11-15";

const en: Record<LegalDoc, LegalContent> = {
  terms: {
    title: "Terms of Trade",
    lead: "These terms apply to the Vortex website and to orders placed through a Vortex trade account. They are operated by KaroVira Intl. P.S.",
    sections: [
      {
        title: "Who these terms are for",
        paragraphs: [
          "The Vortex ordering platform is for businesses: distributors, workshops, fleets and other trade buyers. By opening a trade account or placing an order you confirm that you act for a business and have authority to accept these terms on its behalf.",
        ],
      },
      {
        title: "Trade accounts",
        paragraphs: [
          "Give us accurate company and contact details and keep them up to date. Keep your password confidential: you are responsible for orders placed from your account.",
          "We may decline an application, and may suspend or close an account that is misused, inactive or no longer in good standing.",
        ],
      },
      {
        title: "Product information",
        paragraphs: [
          "Specifications, fitment and OEM cross-references are given in good faith to help you select parts. Check the part number against the vehicle before installation. Images are illustrative.",
        ],
      },
      {
        title: "Prices and stock",
        paragraphs: [
          "Prices are shown in Iranian rial (IRR) and may change without notice. The price on your order is the one shown when you placed it. Any tax and shipping are listed separately at checkout and on the invoice.",
          "Stock levels are indicative and are confirmed when we process your order.",
        ],
      },
      {
        title: "Orders",
        paragraphs: [
          "Placing an order is an offer to buy. The order confirmation email confirms that we received it. A contract is formed only when we accept the order, which is shown as \"Confirmed\" in your order history.",
          "We may decline or cancel an order, for example when stock is not available or a price was shown in error. If we do, we will tell you, and nothing is owed for the cancelled items.",
        ],
      },
      {
        title: "Payment and delivery",
        paragraphs: [
          "Payment and delivery follow the invoice and the trade terms agreed with your account. Delivery dates are estimates. Inspect goods on arrival and report shortages or visible damage within 7 days.",
        ],
      },
      {
        title: "Warranty and returns",
        paragraphs: [
          "Vortex parts are covered against manufacturing defects under the warranty terms agreed for your account. Wear and tear, incorrect installation, accidents and use outside the part's specification are not covered. Contact us before returning any goods.",
        ],
      },
      {
        title: "Liability",
        paragraphs: [
          "As far as the law allows, we are not liable for indirect or consequential loss, such as lost profit or vehicle downtime. Our total liability for an order is limited to the price paid for that order. Nothing in these terms limits liability that cannot be limited by law.",
        ],
      },
      {
        title: "Changes and governing law",
        paragraphs: [
          "We may update these terms. The version published when you place an order applies to that order. These terms are governed by the laws of the place where KaroVira Intl. P.S. is registered.",
        ],
      },
    ],
  },
  privacy: {
    title: "Privacy Policy",
    lead: "How KaroVira Intl. P.S. collects and uses personal data on the Vortex website and ordering platform.",
    sections: [
      {
        title: "What we collect",
        paragraphs: [
          "Account details: your name, company, email address and phone number. Your password is stored only as a one-way hash, and we cannot read it.",
          "Order details: shipping and billing addresses, the products you order, PO numbers and order notes.",
          "Messages you send us through the contact form.",
          "Technical data: your IP address, used briefly to limit repeated sign-in and form attempts, and standard server logs.",
        ],
      },
      {
        title: "Cookies and browser storage",
        paragraphs: [
          "We use only what the site needs to work: a signed sign-in cookie (kept for up to 7 days), a cookie that remembers your language, and browser storage that keeps a guest's cart until they sign in. We do not use advertising or analytics cookies.",
        ],
      },
      {
        title: "How we use it",
        paragraphs: [
          "To run your trade account, process and deliver orders, and send the emails these require: email verification, password reset, order confirmations with invoices, and order status updates. We also use it to answer your messages and keep the platform secure.",
          "We do not sell personal data or send marketing email without your consent.",
        ],
      },
      {
        title: "Service providers",
        paragraphs: [
          "We use trusted providers that process data for us under contract: website hosting, a managed PostgreSQL database (Neon), email delivery (Resend), file storage for product images, and a rate-limiting service. They may only use the data to provide their service to us.",
        ],
      },
      {
        title: "How long we keep it",
        paragraphs: [
          "Account details are kept while your account is open. Order records are kept as long as accounting and tax rules require. Contact messages are kept as long as needed to deal with them. Rate-limit records expire within an hour.",
        ],
      },
      {
        title: "Your rights",
        paragraphs: [
          "You can view and correct your details in your account. To get a copy of your data, have it deleted or ask about how we use it, contact us through the contact page. Some records, such as invoices, may have to be kept by law.",
        ],
      },
      {
        title: "Security",
        paragraphs: [
          "Connections are encrypted (HTTPS), passwords are hashed, and staff access is limited by role. No system is perfectly secure: tell us at once if you think your account has been misused.",
        ],
      },
      {
        title: "Changes",
        paragraphs: ["We may update this policy. The date at the top shows when it last changed."],
      },
    ],
  },
  trademarks: {
    title: "Trademark Notice",
    lead: "The Vortex and V trademarks are owned by KaroVira Intl. P.S.",
    sections: [
      {
        title: "Our trademarks",
        paragraphs: [
          "\"Vortex\", the stylized V mark, the Vortex logo with its red and blue bars, and the Vortex packaging designs are trademarks of KaroVira Intl. P.S.",
          "You may not use them without our written permission. Distributors may use the Vortex name to refer accurately to genuine Vortex products they sell.",
        ],
      },
      {
        title: "Third-party names and part numbers",
        paragraphs: [
          "Vehicle makes, model names and OEM part numbers on this site are used only to describe fitment and compatibility. They belong to their owners. Their use does not mean that those owners are affiliated with Vortex or endorse Vortex products.",
        ],
      },
      {
        title: "Certifications",
        paragraphs: [
          "IATF 16949 is an automotive quality management standard published by the International Automotive Task Force. References to it describe the certification of the facility that makes Vortex parts.",
        ],
      },
      {
        title: "Website content",
        paragraphs: [
          "Text, photographs, line art and product data on this site are protected by copyright. Do not copy them for commercial use without permission.",
          "To report misuse of the Vortex brand or counterfeit parts, please use the contact page.",
        ],
      },
    ],
  },
};

const fa: Record<LegalDoc, LegalContent> = {
  terms: {
    title: "شرایط تجارت",
    lead: "این شرایط بر استفاده از وب‌سایت ورتکس و سفارش‌هایی که از طریق حساب تجاری ورتکس ثبت می‌شوند حاکم است. ورتکس توسط KaroVira Intl. P.S. اداره می‌شود.",
    sections: [
      {
        title: "این شرایط برای چه کسانی است",
        paragraphs: [
          "سامانه سفارش ورتکس ویژه کسب‌وکارهاست: توزیع‌کنندگان، تعمیرگاه‌ها، ناوگان‌ها و دیگر خریداران تجاری. با افتتاح حساب تجاری یا ثبت سفارش تأیید می‌کنید که از طرف یک کسب‌وکار اقدام می‌کنید و اختیار پذیرش این شرایط را از طرف آن دارید.",
        ],
      },
      {
        title: "حساب‌های تجاری",
        paragraphs: [
          "اطلاعات شرکت و تماس خود را درست وارد کنید و به‌روز نگه دارید. رمز عبور خود را محرمانه نگه دارید؛ مسئولیت سفارش‌هایی که از حساب شما ثبت می‌شود با شماست.",
          "ممکن است درخواست افتتاح حساب را نپذیریم و حسابی را که از آن سوءاستفاده شده، غیرفعال مانده یا دیگر شرایط لازم را ندارد، تعلیق یا مسدود کنیم.",
        ],
      },
      {
        title: "اطلاعات محصولات",
        paragraphs: [
          "مشخصات فنی، اطلاعات تطبیق با خودرو و شماره‌های مرجع OEM با حسن نیت و برای کمک به انتخاب قطعه ارائه می‌شوند. پیش از نصب، شماره قطعه را با خودرو تطبیق دهید. تصاویر جنبه نمایشی دارند.",
        ],
      },
      {
        title: "قیمت و موجودی",
        paragraphs: [
          "قیمت‌ها به ریال ایران (IRR) نمایش داده می‌شوند و ممکن است بدون اطلاع قبلی تغییر کنند. قیمت سفارش شما همان قیمتی است که هنگام ثبت سفارش نمایش داده شده است. مالیات و هزینه ارسال، در صورت وجود، جداگانه در صفحه پرداخت و فاکتور آمده است.",
          "موجودی نمایش‌داده‌شده تقریبی است و هنگام پردازش سفارش تأیید می‌شود.",
        ],
      },
      {
        title: "سفارش‌ها",
        paragraphs: [
          "ثبت سفارش به معنای پیشنهاد خرید است. ایمیل تأیید سفارش فقط دریافت سفارش را تأیید می‌کند. قرارداد تنها زمانی منعقد می‌شود که سفارش را بپذیریم؛ این وضعیت در سابقه سفارش‌های شما «تأیید شده» نمایش داده می‌شود.",
          "ممکن است سفارشی را رد یا لغو کنیم، برای مثال وقتی موجودی کافی نیست یا قیمتی به اشتباه نمایش داده شده است. در این صورت به شما اطلاع می‌دهیم و بابت اقلام لغوشده مبلغی بر عهده شما نیست.",
        ],
      },
      {
        title: "پرداخت و تحویل",
        paragraphs: [
          "پرداخت و تحویل طبق فاکتور و شرایط تجاری توافق‌شده برای حساب شما انجام می‌شود. تاریخ‌های تحویل تخمینی‌اند. کالا را هنگام دریافت بررسی کنید و کسری یا آسیب ظاهری را ظرف ۷ روز اطلاع دهید.",
        ],
      },
      {
        title: "ضمانت و مرجوعی",
        paragraphs: [
          "قطعات ورتکس طبق شرایط ضمانت توافق‌شده برای حساب شما در برابر عیوب ساخت ضمانت دارند. فرسودگی عادی، نصب نادرست، تصادف و استفاده خارج از مشخصات قطعه مشمول ضمانت نیست. پیش از مرجوع کردن کالا با ما تماس بگیرید.",
        ],
      },
      {
        title: "مسئولیت",
        paragraphs: [
          "تا جایی که قانون اجازه می‌دهد، مسئولیتی در قبال خسارت‌های غیرمستقیم یا تبعی، مانند عدم‌النفع یا توقف خودرو، نداریم. کل مسئولیت ما در مورد هر سفارش به مبلغ پرداخت‌شده برای همان سفارش محدود است. هیچ بخشی از این شرایط مسئولیتی را که طبق قانون قابل محدود کردن نیست، محدود نمی‌کند.",
        ],
      },
      {
        title: "تغییرات و قانون حاکم",
        paragraphs: [
          "ممکن است این شرایط را به‌روز کنیم. نسخه‌ای که هنگام ثبت سفارش منتشر شده است بر همان سفارش حاکم است. این شرایط تابع قوانین محل ثبت KaroVira Intl. P.S. است.",
        ],
      },
    ],
  },
  privacy: {
    title: "حریم خصوصی",
    lead: "اینکه KaroVira Intl. P.S. چه داده‌های شخصی‌ای را در وب‌سایت و سامانه سفارش ورتکس جمع‌آوری می‌کند و چگونه از آن‌ها استفاده می‌کند.",
    sections: [
      {
        title: "چه اطلاعاتی جمع‌آوری می‌کنیم",
        paragraphs: [
          "اطلاعات حساب: نام، نام شرکت، ایمیل و شماره تلفن. رمز عبور شما فقط به صورت هش یک‌طرفه ذخیره می‌شود و ما نمی‌توانیم آن را بخوانیم.",
          "اطلاعات سفارش: نشانی ارسال و صورتحساب، محصولات سفارش‌داده‌شده، شماره سفارش خرید (PO) و یادداشت‌های سفارش.",
          "پیام‌هایی که از طریق فرم تماس برای ما می‌فرستید.",
          "داده‌های فنی: نشانی IP شما که برای مدت کوتاهی برای محدود کردن تلاش‌های مکرر ورود و ارسال فرم استفاده می‌شود، و گزارش‌های معمول سرور.",
        ],
      },
      {
        title: "کوکی‌ها و حافظه مرورگر",
        paragraphs: [
          "فقط از مواردی استفاده می‌کنیم که سایت برای کار کردن به آن‌ها نیاز دارد: یک کوکی امضاشده ورود (حداکثر ۷ روز)، کوکی‌ای که زبان شما را به خاطر می‌سپارد، و حافظه مرورگر که سبد خرید مهمان را تا زمان ورود نگه می‌دارد. از کوکی‌های تبلیغاتی یا تحلیلی استفاده نمی‌کنیم.",
        ],
      },
      {
        title: "چگونه از آن استفاده می‌کنیم",
        paragraphs: [
          "برای اداره حساب تجاری شما، پردازش و تحویل سفارش‌ها و ارسال ایمیل‌های لازم برای آن‌ها: تأیید ایمیل، بازیابی رمز عبور، تأیید سفارش همراه با فاکتور و اطلاع‌رسانی وضعیت سفارش. همچنین برای پاسخ به پیام‌های شما و حفظ امنیت سامانه.",
          "داده‌های شخصی را نمی‌فروشیم و بدون رضایت شما ایمیل تبلیغاتی نمی‌فرستیم.",
        ],
      },
      {
        title: "ارائه‌دهندگان خدمات",
        paragraphs: [
          "از ارائه‌دهندگان معتبری استفاده می‌کنیم که طبق قرارداد داده‌ها را برای ما پردازش می‌کنند: میزبانی وب‌سایت، پایگاه داده مدیریت‌شده PostgreSQL (Neon)، ارسال ایمیل (Resend)، ذخیره‌سازی فایل برای تصاویر محصولات و سرویس محدودسازی درخواست‌ها. آن‌ها فقط برای ارائه خدمات خود به ما مجاز به استفاده از داده‌ها هستند.",
        ],
      },
      {
        title: "مدت نگهداری",
        paragraphs: [
          "اطلاعات حساب تا زمانی که حساب شما باز است نگهداری می‌شود. سوابق سفارش تا زمانی که مقررات حسابداری و مالیاتی اقتضا کند نگهداری می‌شود. پیام‌های تماس تا زمان رسیدگی نگهداری می‌شوند. سوابق محدودسازی درخواست‌ها ظرف یک ساعت منقضی می‌شوند.",
        ],
      },
      {
        title: "حقوق شما",
        paragraphs: [
          "می‌توانید اطلاعات خود را در حساب کاربری‌تان ببینید و اصلاح کنید. برای دریافت نسخه‌ای از داده‌هایتان، حذف آن‌ها یا پرسش درباره نحوه استفاده از آن‌ها، از طریق صفحه تماس با ما در ارتباط باشید. برخی سوابق، مانند فاکتورها، ممکن است طبق قانون باید نگهداری شوند.",
        ],
      },
      {
        title: "امنیت",
        paragraphs: [
          "ارتباطات رمزگذاری‌شده (HTTPS) است، رمزهای عبور هش می‌شوند و دسترسی کارکنان بر اساس نقش محدود است. هیچ سامانه‌ای کاملاً امن نیست: اگر فکر می‌کنید از حساب شما سوءاستفاده شده است، فوراً به ما اطلاع دهید.",
        ],
      },
      {
        title: "تغییرات",
        paragraphs: ["ممکن است این سیاست را به‌روز کنیم. تاریخ بالای صفحه زمان آخرین تغییر را نشان می‌دهد."],
      },
    ],
  },
  trademarks: {
    title: "اطلاعیه علائم تجاری",
    lead: "علائم تجاری Vortex و V متعلق به KaroVira Intl. P.S. است.",
    sections: [
      {
        title: "علائم تجاری ما",
        paragraphs: [
          "«Vortex»، نشان V، لوگوی ورتکس با نوارهای قرمز و آبی و طرح‌های بسته‌بندی ورتکس علائم تجاری KaroVira Intl. P.S. هستند.",
          "استفاده از آن‌ها بدون اجازه کتبی ما مجاز نیست. توزیع‌کنندگان می‌توانند برای اشاره درست به محصولات اصل ورتکس که می‌فروشند از نام ورتکس استفاده کنند.",
        ],
      },
      {
        title: "نام‌ها و شماره قطعات اشخاص ثالث",
        paragraphs: [
          "نام سازندگان و مدل‌های خودرو و شماره قطعات OEM در این سایت فقط برای توصیف تطبیق و سازگاری قطعات به کار رفته‌اند و متعلق به صاحبان آن‌ها هستند. استفاده از آن‌ها به معنای وابستگی آن صاحبان به ورتکس یا تأیید محصولات ورتکس از سوی آن‌ها نیست.",
        ],
      },
      {
        title: "گواهی‌نامه‌ها",
        paragraphs: [
          "IATF 16949 استاندارد مدیریت کیفیت خودرو است که کارگروه بین‌المللی خودرو (IATF) منتشر کرده است. اشاره به آن، گواهی‌نامه کارخانه سازنده قطعات ورتکس را توصیف می‌کند.",
        ],
      },
      {
        title: "محتوای وب‌سایت",
        paragraphs: [
          "متن‌ها، عکس‌ها، طرح‌های خطی و داده‌های محصولات این سایت تحت حمایت قانون حق نشر هستند. بدون اجازه، آن‌ها را برای استفاده تجاری کپی نکنید.",
          "برای گزارش سوءاستفاده از نام تجاری ورتکس یا قطعات تقلبی، از صفحه تماس استفاده کنید.",
        ],
      },
    ],
  },
};

export const legalContent = (locale: AppLocale, doc: LegalDoc): LegalContent => (locale === "fa" ? fa : en)[doc];
