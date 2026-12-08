import { useRef } from "react";
import { UploadCloud } from "lucide-react";
import { resolveIconPath } from "../utils/resolveIconPath";

type IconPickerProps = {
  mode?: "item" | "service"; 
  selected?: { type: "default" | "upload"; value: string } | null;
  onSelectDefault: (key: string) => void;
  onUpload: (file: File) => void;
};

// Item icons
const ITEM_ICONS = [
  { key: "shirt", label: "Shirt" },
  { key: "pant", label: "Pant" },
  { key: "whites", label: "Whites" },
  { key: "womens_cloth", label: "Women's Cloth" },
  { key: "bedsheet", label: "Bedsheet" },
  { key: "screen", label: "Screen" },
];

// Service icons
const SERVICE_ICONS = [
  { key: "washing", label: "Washing" },
  { key: "dry", label: "Dry" },
  { key: "iron", label: "Iron" },
];

export default function IconPicker({
  mode = "item",
  selected,
  onSelectDefault,
  onUpload,
}: IconPickerProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);

  // Select icons based on mode
  const ICONS = mode === "service" ? SERVICE_ICONS : ITEM_ICONS;

  return (
    <div className="space-y-2">

      {/* Icons grid */}
      <div className="grid grid-cols-6 gap-2">

        {/* Default icons */}
        {ICONS.map((icon) => (
          <button
            key={icon.key}
            type="button"
            onClick={() => onSelectDefault(icon.key)}
            className={`flex flex-col items-center p-2 rounded border transition
              ${
                selected?.type === "default" && selected.value === icon.key
                  ? "border-blue-500 bg-blue-50"
                  : "border-gray-200 hover:border-gray-300"
              }
            `}
          >
            <img
              src={`/icons/${icon.key}.png`}
              alt={icon.label}
              className="w-8 h-8 object-contain"
            />
            <span className="text-[10px] mt-1 text-center">{icon.label}</span>
          </button>
        ))}

        {/* Upload button */}
        <button
          type="button"
          className="flex flex-col items-center p-2 rounded border border-dashed hover:border-gray-400"
          onClick={() => fileRef.current?.click()}
        >
          <UploadCloud className="w-6 h-6" />
          <span className="text-xs mt-1">Upload</span>
        </button>
      </div>

      {/* Uploaded icon preview */}
      {selected?.type === "upload" && selected.value && (
        <div className="flex justify-center mt-3">
          <img
            src={resolveIconPath(selected.value) || ""}
            alt="Uploaded icon"
            className="w-12 h-12 object-contain border rounded"
          />
        </div>
      )}

      {/* Hidden input */}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onUpload(file);
          e.currentTarget.value = "";
        }}
      />
    </div>
  );
}
