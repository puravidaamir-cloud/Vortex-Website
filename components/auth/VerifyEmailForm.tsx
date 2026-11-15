"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Notice } from "@/components/auth/Notice";
import { Button, buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { verifyEmailAction } from "@/lib/auth/actions";

/**
 * Verification needs a click, not just opening the link. Mail scanners
 * prefetch links, and a click keeps the change inside a Server Action.
 */
export function VerifyEmailForm({ token }: { token: string }) {
  const t = useTranslations("Auth");
  const [pending, startTransition] = useTransition();
  const [state, setState] = useState<"idle" | "invalid" | "expired" | "unknown">("idle");
  const [verified, setVerified] = useState(false);

  const onVerify = () =>
    startTransition(async () => {
      try {
        const result = await verifyEmailAction({ token });
        if (result.ok) setVerified(true);
        else setState(result.error ?? "invalid");
      } catch {
        setState("unknown");
      }
    });

  if (verified) {
    return (
      <div className="flex flex-col gap-4">
        <Notice tone="success">{t("login.notices.verified")}</Notice>
        <Link href={{ pathname: "/login", query: { notice: "verified" } }} className={buttonVariants({ variant: "cta", size: "lg" })}>
          {t("verify.goLogin")}
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {state !== "idle" && <Notice tone="error">{t(`verify.errors.${state}`)}</Notice>}
      {state === "idle" || state === "unknown" ? (
        <Button type="button" variant="cta" size="lg" onClick={onVerify} disabled={pending}>
          {t("verify.submit")}
        </Button>
      ) : (
        <Link href="/login" className={buttonVariants({ variant: "outline", size: "lg" })}>
          {t("verify.goLogin")}
        </Link>
      )}
    </div>
  );
}
