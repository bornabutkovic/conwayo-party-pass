import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { AttendeeField, FieldError } from "@/lib/attendeeFields";

interface Props {
  id: string;
  field: AttendeeField;
  value: string;
  onChange: (value: string) => void;
  lang: "hr" | "en";
  error?: FieldError | null;
  labelClassName?: string;
}

const INPUT_TYPE: Record<string, string> = { phone: "tel", email: "email" };

export function AttendeeExtraFieldInput({ id, field, value, onChange, lang, error, labelClassName }: Props) {
  const label = field.label[lang] || field.label.hr;
  return (
    <div>
      <Label htmlFor={id} className={labelClassName}>
        {label}
        {field.required ? " *" : ""}
      </Label>
      {field.type === "select" ? (
        <Select value={value || undefined} onValueChange={onChange}>
          <SelectTrigger id={id} aria-invalid={!!error}>
            <SelectValue placeholder={lang === "hr" ? "Odaberite" : "Select"} />
          </SelectTrigger>
          <SelectContent>
            {(field.options ?? []).map((opt) => (
              <SelectItem key={opt} value={opt}>
                {opt}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        <Input
          id={id}
          type={INPUT_TYPE[field.type] ?? "text"}
          inputMode={field.type === "oib" ? "numeric" : undefined}
          maxLength={field.type === "oib" ? 11 : field.type === "phone" ? 20 : 200}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!error}
        />
      )}
      {error && <p className="mt-1 text-xs text-destructive">{error[lang]}</p>}
    </div>
  );
}
