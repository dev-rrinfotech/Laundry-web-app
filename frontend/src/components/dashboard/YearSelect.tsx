import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/Select";

type YearSelectProps = {
  value: number;
  onChange: (year: number) => void;
  startYear?: number;
};

export default function YearSelect({
  value,
  onChange,
  startYear = 2025,
}: YearSelectProps) {
  const currentYear = new Date().getFullYear();

  const years = [];
  for (let y = currentYear; y >= startYear; y--) {
    years.push(y);
  }

  return (
    <Select
      value={String(value)}
      onValueChange={(v) => onChange(Number(v))}
    >
      <SelectTrigger className="w-[80px] h-4">
        <SelectValue />
      </SelectTrigger>

      <SelectContent
        className="max-h-[240px] overflow-y-auto"
        position="popper"
        sideOffset={6}
      >
        {years.map((y) => (
          <SelectItem key={y} value={String(y)}>
            {y}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
