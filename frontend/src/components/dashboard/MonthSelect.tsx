import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/Select";

type MonthSelectProps = {
  value: number;
  onChange: (month: number) => void;
};

const MONTHS = [
  "January", "February", "March", "April",
  "May", "June", "July", "August",
  "September", "October", "November", "December",
];

export default function MonthSelect({
  value,
  onChange,
}: MonthSelectProps) {
  return (
    <Select
      value={String(value)}
      onValueChange={(v) => onChange(Number(v))}
    >
      <SelectTrigger className="w-[110px] h-4">
        <SelectValue />
      </SelectTrigger>

      <SelectContent
        className="max-h-[240px] overflow-y-auto"
        position="popper"
        sideOffset={6}
      >
        {MONTHS.map((m, i) => (
          <SelectItem key={i + 1} value={String(i + 1)}>
            {m}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
