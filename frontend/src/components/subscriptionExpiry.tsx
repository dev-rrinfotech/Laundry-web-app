import { useEffect, useState } from "react";
import { Button } from "./ui/button";

export function SubscriptionBlockedModal() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const handler = (e: any) => {
      setMessage(e.detail?.message || "");
      setOpen(true);
    };

    window.addEventListener("subscription-blocked", handler);

    return () =>
      window.removeEventListener(
        "subscription-blocked",
        handler
      );
  }, []);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-xl bg-white border border-gray-100 shadow-xl p-6">
        {/* Header */}
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-50">
            <svg
              className="h-5 w-5 text-amber-600"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v4m0 4h.01M12 2a10 10 0 100 20 10 10 0 000-20z"
              />
            </svg>
          </div>

          <div className="flex-1">
            <h2 className="text-base font-semibold text-gray-900">
              Subscription required
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              {message}
            </p>
            <p className="mt-1 text-sm text-gray-600">
              Kindly contact sales team
            </p>
          </div>
        </div>

        {/* Divider */}
        <div className="my-4 h-px bg-gray-100" />

        {/* Footer */}
        <div className="flex justify-end gap-2">
          <Button
            variant="secondary"
            onClick={() => setOpen(false)}
          >
            Close
          </Button>

        </div>
      </div>
    </div>
  );
}
