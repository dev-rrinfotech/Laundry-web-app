import { useEffect, useState } from "react";
import { Button } from "./ui/button";
import { useNavigate } from "react-router-dom";

export function SessionExpiredModal() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const handler = (e: any) => {
      setMessage(
        e.detail?.message ||
          "Your session has expired. Please login again."
      );
      setOpen(true);
    };

    window.addEventListener("auth-expired", handler);
    return () =>
      window.removeEventListener("auth-expired", handler);
  }, []);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-xl bg-white shadow-xl border border-gray-100 p-6">
        {/* Header */}
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-50">
            <svg
              className="h-5 w-5 text-red-600"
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
              Session expired
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              {message}
            </p>
          </div>
        </div>

        {/* Divider */}
        <div className="my-4 h-px bg-gray-100" />

        {/* Footer */}
        <div className="flex justify-end">
          <Button
            className="px-6"
            onClick={() => {
              setOpen(false);
              navigate("/store/login");
            }}
          >
            Login again
          </Button>
        </div>
      </div>
    </div>
  );
}
