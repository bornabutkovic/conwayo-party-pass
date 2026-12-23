import { useRef, useState } from "react";
import { FileText, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import {
  attendeeFieldNote,
  registrationFileError,
  registrationFileExtension,
  REGISTRATION_FILES_BUCKET,
  type AttendeeField,
  type FieldError,
} from "@/lib/attendeeFields";

interface Props {
  id: string;
  field: AttendeeField;
  value: string;
  onChange: (value: string) => void;
  lang: "hr" | "en";
  error?: FieldError | null;
  labelClassName?: string;
  /** Needed for "file" fields: uploads are stored under this event. */
  eventId?: string;
  /** Called with true when an upload starts and false when it ends, so the form can hold its submit. */
  onUploadingChange?: (uploading: boolean) => void;
}

const INPUT_TYPE: Record<string, string> = { phone: "tel", email: "email" };

export function AttendeeExtraFieldInput({ id, field, value, onChange, lang, error, labelClassName, eventId, onUploadingChange }: Props) {
  const label = field.label[lang] || field.label.hr;
  const note = attendeeFieldNote(field, value, lang);
  return (
    <div>
      <Label htmlFor={id} className={labelClassName}>
        {label}
        {field.required ? " *" : ""}
      </Label>
      {field.type === "file" ? (
        <FileFieldInput id={id} value={value} onChange={onChange} lang={lang} eventId={eventId} invalid={!!error} onUploadingChange={onUploadingChange} />
      ) : field.type === "select" ? (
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
      {note && <p className="mt-1 whitespace-pre-line text-xs text-muted-foreground">{note}</p>}
      {error && <p className="mt-1 text-xs text-destructive">{error[lang]}</p>}
    </div>
  );
}

interface FileProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  lang: "hr" | "en";
  eventId?: string;
  invalid: boolean;
  onUploadingChange?: (uploading: boolean) => void;
}

/** Uploads the chosen document as soon as it is picked; the field value is its storage path. */
function FileFieldInput({ id, value, onChange, lang, eventId, invalid, onUploadingChange }: FileProps) {
  const L = (hr: string, en: string) => (lang === "hr" ? hr : en);
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [fileName, setFileName] = useState("");
  const [uploadError, setUploadError] = useState<FieldError | null>(null);

  const pick = async (file: File | undefined) => {
    if (inputRef.current) inputRef.current.value = "";
    if (!file) return;
    const problem = registrationFileError(file);
    if (problem) return setUploadError(problem);
    const ext = registrationFileExtension(file);
    if (!eventId || !ext) return;
    setUploadError(null);
    setUploading(true);
    onUploadingChange?.(true);
    try {
      const path = `${eventId}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage
        .from(REGISTRATION_FILES_BUCKET)
        .upload(path, file, { upsert: false, contentType: file.type || undefined });
      if (error) throw error;
      setFileName(file.name);
      onChange(path);
    } catch (e) {
      console.error("Registration document upload failed:", e);
      setUploadError({
        hr: "Dokument nije učitan. Pokušajte ponovno.",
        en: "The document could not be uploaded. Please try again.",
      });
    } finally {
      setUploading(false);
      onUploadingChange?.(false);
    }
  };

  return (
    <div>
      {value && !uploading ? (
        <div className="flex items-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm">
          <FileText className="h-4 w-4 shrink-0 text-primary" />
          <span className="min-w-0 flex-1 break-all text-foreground">{fileName || L("Dokument je učitan", "Document uploaded")}</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 shrink-0 px-2"
            onClick={() => { setFileName(""); onChange(""); }}
          >
            <X className="mr-1 h-3.5 w-3.5" />
            {L("Ukloni", "Remove")}
          </Button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <Input
            id={id}
            ref={inputRef}
            type="file"
            accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png"
            disabled={uploading}
            aria-invalid={invalid || !!uploadError}
            onChange={(e) => pick(e.target.files?.[0])}
          />
          {uploading && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-muted-foreground" aria-label={L("Učitavanje", "Uploading")} />}
        </div>
      )}
      <p className="mt-1 text-xs text-muted-foreground">
        {L(
          "PDF, JPG ili PNG, najviše 5 MB. Dokument se koristi isključivo za provjeru prava na ovu prijavu.",
          "PDF, JPG or PNG, up to 5 MB. The document is used only to verify eligibility for this registration.",
        )}
      </p>
      {uploadError && <p className="mt-1 text-xs text-destructive" role="alert">{uploadError[lang]}</p>}
    </div>
  );
}
