import { useTheme } from "@/context/Theme";

export default function LoanDate({
  value,
  minimum,
  maximum,
  onSelect,
}: {
  value: string;
  minimum?: string;
  maximum?: string;
  onSelect: (day: string) => void;
  onClose: () => void;
}) {
  const theme = useTheme();
  const { Colors } = theme;
  return (
    <input
      aria-label="Choose date"
      type="date"
      min={minimum}
      max={maximum}
      value={value}
      onChange={(event) => onSelect(event.target.value)}
      style={{
        padding: 10,
        fontSize: 16,
        color: Colors.ink,
        borderRadius: 12,
        border: "1px solid " + Colors.border,
      }}
    />
  );
}
