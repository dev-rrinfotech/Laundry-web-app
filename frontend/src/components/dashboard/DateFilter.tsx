import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/Select";

type Period = "MONTH" | "YEAR";

type DateFilterProps = {
  value: Period;
  onChange: (v: Period) => void;
  showYear?: boolean;
};

export default function DateFilter({
  value,
  onChange,
  showYear = true,
}: DateFilterProps) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as Period)}>
      <SelectTrigger className="w-[90px] h-4">
        <SelectValue />
      </SelectTrigger>

      <SelectContent>
        <SelectItem value="MONTH">Month</SelectItem>
        {showYear && <SelectItem value="YEAR">Year</SelectItem>}
      </SelectContent>
    </Select>
  );
}
