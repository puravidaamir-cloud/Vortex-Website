import { getTranslations } from "next-intl/server";
import { getCompanyInfo } from "@/lib/settings";

/**
 * Floating "chat on WhatsApp" button for the public site. The number comes from
 * Admin → Settings (company → WhatsApp number); until one is saved the button is
 * not rendered at all. Sits at the bottom inline-end corner, clear of the iOS
 * home indicator, and opens WhatsApp in a new tab.
 */
export async function WhatsAppButton() {
  const [{ whatsapp }, t] = await Promise.all([getCompanyInfo(), getTranslations("Site")]);
  if (!whatsapp) return null;
  const label = t("whatsapp");
  return (
    <a
      href={`https://wa.me/${whatsapp}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      className="group fixed end-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 flex size-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_12px_30px_-8px_rgba(37,211,102,0.6)] ring-4 ring-white/70 transition-transform duration-300 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-navy motion-reduce:transition-none sm:end-6 sm:bottom-6 sm:size-14 print:hidden"
    >
      {/* Speech bubble with a handset: the conventional chat-on-WhatsApp glyph, drawn inline. */}
      <svg viewBox="0 0 32 32" aria-hidden className="size-6 sm:size-7" fill="currentColor">
        <path d="M16 3.2A12.7 12.7 0 0 0 5.2 22.6L3.5 28.8l6.4-1.7A12.8 12.8 0 1 0 16 3.2Zm0 23.2a10.5 10.5 0 0 1-5.4-1.5l-.4-.2-3.8 1 1-3.7-.2-.4A10.5 10.5 0 1 1 16 26.4Zm5.8-7.9c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1a8.6 8.6 0 0 1-2.5-1.6 9.6 9.6 0 0 1-1.8-2.2c-.2-.3 0-.5.1-.7l.5-.6.3-.5a.6.6 0 0 0 0-.6c0-.1-.7-1.7-1-2.3s-.5-.5-.7-.5h-.6a1.2 1.2 0 0 0-.9.4 3.6 3.6 0 0 0-1.1 2.7 6.3 6.3 0 0 0 1.3 3.3 14.4 14.4 0 0 0 5.5 4.9c2 .9 2.8.9 3.8.8a3.2 3.2 0 0 0 2.1-1.5 2.6 2.6 0 0 0 .2-1.5c-.1-.1-.3-.2-.6-.3Z" />
      </svg>
    </a>
  );
}
