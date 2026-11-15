"use client";

import { useTransition } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { resendNotificationAction } from "@/lib/admin/orders";

/** Retries a failed order email (same idempotency key, so it can't double-send). */
export function ResendButton({ logId, label }: { logId: string; label: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="self-start"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await resendNotificationAction(logId);
        })
      }
    >
      <RotateCcw aria-hidden />
      {label}
    </Button>
  );
}
