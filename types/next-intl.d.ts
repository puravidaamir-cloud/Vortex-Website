import type messages from "../messages/en.json";
import type { AppLocale } from "../i18n/routing";

// Type-checks translation keys against the English catalog (fa.json must mirror it).
declare module "next-intl" {
  interface AppConfig {
    Locale: AppLocale;
    Messages: typeof messages;
  }
}
