import { useState } from "react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import IconPicker from "../components/IconPicker";

type Props = {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: any) => void;
  itemId: number | string;
};

export default function ServiceModal({ open, onClose, onSubmit, itemId }: Props) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState<number | string>("");
  const [icon, setIcon] = useState<{ type: "default" | "upload"; value: string } | null>(
    null
  );

  const uploadIcon = async (file: File) => {
    // implement your upload logic… (S3, local server, etc)
    const url = URL.createObjectURL(file);
    setIcon({ type: "upload", value: url });
  };

  const handleSubmit = () => {
    onSubmit({
      name,
      price,
      icon,
      itemId,
    });
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-neutral-900 rounded-xl p-6 w-full max-w-lg space-y-4">
        <h2 className="text-xl font-semibold">Add Service</h2>

        <Input
          placeholder="Service name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        <Input
          type="number"
          placeholder="Price"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />

        <IconPicker
          selected={icon}
          onSelectDefault={(k: string) =>
            setIcon({ type: "default", value: k })
          }
          onUpload={(file: File) => uploadIcon(file)}
        />

        <div className="flex justify-end gap-3 pt-4">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>

          <Button onClick={handleSubmit}>Save</Button>
        </div>
      </div>
    </div>
  );
}
