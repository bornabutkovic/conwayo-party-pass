import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useLanguage } from "@/hooks/useLanguage";
import { ConvwayoHeader } from "@/components/ConvwayoHeader";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import {
  ABSTRACT_AUTHORS_MAX,
  ABSTRACT_TITLE_MAX,
  ABSTRACT_TYPES,
  ProgramPublicError,
  abstractErrors,
  abstractSize,
  formatProgramDate,
  getAbstractInfo,
  submitAbstract,
  type AbstractDraft,
  type AbstractField,
} from "@/lib/programPublic";

const copy = {
  hr: {
    heading: "Predaja sažetka",
    deadline: "Rok za predaju:",
    loading: "Učitavanje...",
    closedTitle: "Predaja sažetaka",
    closedFallback: "Predaja sažetaka trenutno nije dostupna.",
    loadError: "Podatke nije moguće učitati. Pokušajte ponovno.",
    retry: "Pokušaj ponovno",
    backToEvent: "Natrag na događaj",
    title: "Naslov",
    authors: "Autori i ustanove",
    authorsHelp: "Navedite sve autore i njihove ustanove.",
    body: "Tekst sažetka",
    abstractType: "Tip sažetka",
    section: "Sekcija",
    topic: "Tema",
    choose: "Odaberite",
    blind: "Recenzija je anonimna: u naslovu i tekstu sažetka ne navodite imena autora ni ustanove.",
    required: "Ovo polje je obavezno.",
    tooLong: "Sažetak je predug.",
    words: "riječi",
    chars: "znakova",
    type: "Način izlaganja",
    oral: "Usmeno izlaganje",
    poster: "Poster",
    presenterName: "Ime i prezime izlagača",
    presenterEmail: "E-mail izlagača",
    privacyA: "Sažetak ne sadrži podatke po kojima se može prepoznati pacijent. Upoznat/a sam s ",
    privacyLink: "pravilima privatnosti",
    privacyB: ".",
    submit: "Pošalji sažetak",
    submitting: "Slanje...",
    genericError: "Slanje nije uspjelo. Pokušajte ponovno.",
    fixErrors: "Provjerite označena polja.",
    doneTitle: "Sažetak je zaprimljen",
    doneDesc: "Hvala. Vaš sažetak je uspješno predan.",
    another: "Predaj još jedan sažetak",
  },
  en: {
    heading: "Abstract submission",
    deadline: "Submission deadline:",
    loading: "Loading...",
    closedTitle: "Abstract submission",
    closedFallback: "Abstract submission is not available at the moment.",
    loadError: "The details could not be loaded. Please try again.",
    retry: "Try again",
    backToEvent: "Back to the event",
    title: "Title",
    authors: "Authors and institutions",
    authorsHelp: "List all authors and their institutions.",
    body: "Abstract text",
    abstractType: "Abstract type",
    section: "Section",
    topic: "Topic",
    choose: "Select",
    blind: "Review is anonymous: do not mention author names or institutions in the title or abstract text.",
    required: "This field is required.",
    tooLong: "The abstract is too long.",
    words: "words",
    chars: "characters",
    type: "Presentation type",
    oral: "Oral presentation",
    poster: "Poster",
    presenterName: "Presenter's full name",
    presenterEmail: "Presenter's e-mail",
    privacyA: "The abstract contains no data by which a patient can be identified. I have read the ",
    privacyLink: "privacy policy",
    privacyB: ".",
    submit: "Submit abstract",
    submitting: "Sending...",
    genericError: "Sending failed. Please try again.",
    fixErrors: "Please check the highlighted fields.",
    doneTitle: "Abstract received",
    doneDesc: "Thank you. Your abstract has been submitted.",
    another: "Submit another abstract",
  },
};

const EMPTY: AbstractDraft = {
  title: "",
  authors: "",
  body: "",
  presentation_type: "",
  presenter_name: "",
  presenter_email: "",
  privacy_accepted: false,
};

export default function EventAbstract() {
  const { slug = "" } = useParams();
  const { lang } = useLanguage();
  const c = copy[lang];

  const info = useQuery({
    queryKey: ["program-public", "abstract", slug],
    queryFn: () => getAbstractInfo(slug),
    enabled: slug.length > 0,
    retry: (count, err) => !(err instanceof ProgramPublicError && err.status >= 400 && err.status < 500) && count < 2,
  });

  const [draft, setDraft] = useState<AbstractDraft>(EMPTY);
  const [website, setWebsite] = useState("");
  const [showErrors, setShowErrors] = useState(false);
  const [done, setDone] = useState(false);

  const [typeKey, setTypeKey] = useState("");
  const [parts, setParts] = useState<string[]>([]);
  const [sectionName, setSectionName] = useState("");
  const [topic, setTopic] = useState("");

  const maxChars = info.data?.max_chars ?? 0;
  // Types, sections and topics appear only when the organiser has set them up.
  const types = (info.data?.types ?? []).filter((t) => ABSTRACT_TYPES[t.key]);
  const sections = info.data?.sections ?? [];
  const typed = types.length > 0;
  const typeCfg = types.find((t) => t.key === typeKey) ?? (types.length === 1 ? types[0] : undefined);
  const typeDef = typeCfg ? ABSTRACT_TYPES[typeCfg.key] : undefined;
  const values = typeDef ? typeDef.parts.map((_, i) => parts[i] ?? "") : [];
  const size = typeCfg ? abstractSize(values, typeCfg.unit) : 0;
  const tooBig = !!typeCfg && size > typeCfg.limit;
  const section = sections.find((s) => s.name === sectionName);

  // With typed abstracts the single text field is replaced, so its checks do not apply.
  const errors: Partial<Record<AbstractField, string>> = abstractErrors(
    typed ? { ...draft, body: "-" } : draft,
    typed ? 1 : maxChars,
    lang,
  );
  const extra = {
    type: typed && !typeCfg ? c.required : undefined,
    parts: values.map((v) => (v.trim() ? undefined : c.required)),
    size: tooBig ? c.tooLong : undefined,
    section: sections.length > 0 && !section ? c.required : undefined,
    topic: section && section.topics.length > 0 && !section.topics.includes(topic) ? c.required : undefined,
  };
  const extraInvalid = !!(extra.type || extra.size || extra.section || extra.topic || extra.parts.some(Boolean));
  const invalid = Object.keys(errors).length > 0 || extraInvalid;
  const err = (k: AbstractField) => (showErrors ? errors[k] : undefined);
  const set = <K extends keyof AbstractDraft>(k: K, v: AbstractDraft[K]) => setDraft((d) => ({ ...d, [k]: v }));

  const submit = useMutation({
    mutationFn: () =>
      submitAbstract({
        slug,
        title: draft.title.trim(),
        authors: draft.authors.trim(),
        body: draft.body,
        presentation_type: draft.presentation_type as "oral" | "poster",
        presenter_name: draft.presenter_name.trim(),
        presenter_email: draft.presenter_email.trim(),
        website,
        lang,
        ...(typeCfg ? { abstract_type: typeCfg.key, parts: values } : {}),
        ...(section ? { section: section.name, topic } : {}),
      }),
    onSuccess: () => {
      setDone(true);
      setDraft(EMPTY);
      setTypeKey("");
      setParts([]);
      setSectionName("");
      setTopic("");
      setShowErrors(false);
      window.scrollTo({ top: 0 });
    },
  });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submit.isPending) return;
    setShowErrors(true);
    submit.reset();
    if (invalid) return;
    submit.mutate();
  };

  const submitError = submit.isError
    ? (submit.error instanceof ProgramPublicError && submit.error.message) || c.genericError
    : null;
  const loadError = info.error instanceof ProgramPublicError ? info.error : null;
  const closed = !!loadError && loadError.status >= 400 && loadError.status < 500;
  const over = draft.body.length > maxChars;

  return (
    <div className="min-h-screen bg-background">
      <ConvwayoHeader />
      <section className="container mx-auto px-4 py-10 md:py-14">
        <div className="mx-auto max-w-2xl">
          {(info.isLoading || !slug) && (
            <Card>
              <CardContent className="flex items-center justify-center gap-2 py-10 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin" />
                <span className="text-sm">{c.loading}</span>
              </CardContent>
            </Card>
          )}

          {info.isError && (
            <Card>
              <CardHeader>
                <CardTitle className="font-display">{c.closedTitle}</CardTitle>
                <CardDescription role="alert">
                  {closed ? loadError?.message || c.closedFallback : c.loadError}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-3">
                {!closed && <Button onClick={() => info.refetch()}>{c.retry}</Button>}
                <Button asChild variant="outline">
                  <Link to={`/event/${slug}`}>{c.backToEvent}</Link>
                </Button>
              </CardContent>
            </Card>
          )}

          {info.data && done && (
            <Card>
              <CardHeader>
                <CheckCircle2 className="h-10 w-10 text-primary" aria-hidden />
                <CardTitle className="font-display">{c.doneTitle}</CardTitle>
                <CardDescription>
                  {c.doneDesc} {info.data.event_name}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-3">
                <Button onClick={() => setDone(false)}>{c.another}</Button>
                <Button asChild variant="outline">
                  <Link to={`/event/${slug}`}>{c.backToEvent}</Link>
                </Button>
              </CardContent>
            </Card>
          )}

          {info.data && !done && (
            <Card>
              <CardHeader>
                <p className="text-sm font-medium text-muted-foreground">{info.data.event_name}</p>
                <CardTitle className="font-display text-2xl">{c.heading}</CardTitle>
                {formatProgramDate(info.data.deadline, lang) && (
                  <CardDescription>
                    {c.deadline} {formatProgramDate(info.data.deadline, lang)}
                  </CardDescription>
                )}
              </CardHeader>
              <CardContent>
                <form onSubmit={onSubmit} noValidate className="space-y-5">
                  <div>
                    <Label htmlFor="abs_title">{c.title} *</Label>
                    <Input
                      id="abs_title"
                      value={draft.title}
                      maxLength={ABSTRACT_TITLE_MAX}
                      onChange={(e) => set("title", e.target.value)}
                      aria-invalid={!!err("title")}
                    />
                    <FieldFoot error={err("title")} count={`${draft.title.length} / ${ABSTRACT_TITLE_MAX}`} />
                  </div>

                  <div>
                    <Label htmlFor="abs_authors">{c.authors} *</Label>
                    <Textarea
                      id="abs_authors"
                      rows={3}
                      value={draft.authors}
                      maxLength={ABSTRACT_AUTHORS_MAX}
                      onChange={(e) => set("authors", e.target.value)}
                      aria-invalid={!!err("authors")}
                    />
                    <FieldFoot
                      error={err("authors")}
                      help={c.authorsHelp}
                      count={`${draft.authors.length} / ${ABSTRACT_AUTHORS_MAX}`}
                    />
                  </div>

                  {sections.length > 0 && (
                    <div className="grid gap-5 sm:grid-cols-2">
                      <div>
                        <Label htmlFor="abs_section">{c.section} *</Label>
                        <NativeSelect
                          id="abs_section"
                          value={sectionName}
                          placeholder={c.choose}
                          options={sections.map((s) => [s.name, s.name])}
                          onChange={(v) => { setSectionName(v); setTopic(""); }}
                        />
                        <FieldFoot error={showErrors ? extra.section : undefined} />
                      </div>
                      {section && section.topics.length > 0 && (
                        <div>
                          <Label htmlFor="abs_topic">{c.topic} *</Label>
                          <NativeSelect
                            id="abs_topic"
                            value={topic}
                            placeholder={c.choose}
                            options={section.topics.map((t) => [t, t])}
                            onChange={setTopic}
                          />
                          <FieldFoot error={showErrors ? extra.topic : undefined} />
                        </div>
                      )}
                    </div>
                  )}

                  {types.length > 1 && (
                    <div>
                      <Label htmlFor="abs_kind">{c.abstractType} *</Label>
                      <NativeSelect
                        id="abs_kind"
                        value={typeKey}
                        placeholder={c.choose}
                        options={types.map((t) => [t.key, ABSTRACT_TYPES[t.key][lang]])}
                        onChange={setTypeKey}
                      />
                      <FieldFoot error={showErrors ? extra.type : undefined} />
                    </div>
                  )}

                  {info.data.blind_review && (
                    <Alert>
                      <AlertDescription>{c.blind}</AlertDescription>
                    </Alert>
                  )}

                  {typeCfg && typeDef && (
                    <div className="space-y-4">
                      {typeDef.parts.map((part, i) => (
                        <div key={`${typeCfg.key}-${i}`}>
                          <Label htmlFor={`abs_part_${i}`}>{part[lang]} *</Label>
                          <Textarea
                            id={`abs_part_${i}`}
                            rows={typeDef.parts.length === 1 ? 12 : 5}
                            value={values[i]}
                            onChange={(e) => {
                              const next = [...values];
                              next[i] = e.target.value;
                              setParts(next);
                            }}
                            aria-invalid={tooBig || (showErrors && !!extra.parts[i])}
                          />
                          <FieldFoot error={showErrors ? extra.parts[i] : undefined} />
                        </div>
                      ))}
                      <FieldFoot
                        error={extra.size}
                        count={`${size} / ${typeCfg.limit} ${typeCfg.unit === "words" ? c.words : c.chars}`}
                        countOver={tooBig}
                      />
                    </div>
                  )}

                  {!typed && (
                    <div>
                      <Label htmlFor="abs_body">{c.body} *</Label>
                      <Textarea
                        id="abs_body"
                        rows={12}
                        value={draft.body}
                        onChange={(e) => set("body", e.target.value)}
                        aria-invalid={over || !!err("body")}
                      />
                      <FieldFoot
                        error={over ? errors.body : err("body")}
                        count={`${draft.body.length} / ${maxChars}`}
                        countOver={over}
                        countTestId="abstract-char-count"
                      />
                    </div>
                  )}

                  <div>
                    <Label id="abs_type_label">{c.type} *</Label>
                    <RadioGroup
                      aria-labelledby="abs_type_label"
                      value={draft.presentation_type}
                      onValueChange={(v) => set("presentation_type", v)}
                      className="mt-2 flex flex-wrap gap-6"
                    >
                      <div className="flex items-center gap-2">
                        <RadioGroupItem value="oral" id="abs_oral" />
                        <Label htmlFor="abs_oral" className="font-normal">{c.oral}</Label>
                      </div>
                      <div className="flex items-center gap-2">
                        <RadioGroupItem value="poster" id="abs_poster" />
                        <Label htmlFor="abs_poster" className="font-normal">{c.poster}</Label>
                      </div>
                    </RadioGroup>
                    <FieldFoot error={err("presentation_type")} />
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="abs_presenter">{c.presenterName} *</Label>
                      <Input
                        id="abs_presenter"
                        autoComplete="name"
                        maxLength={200}
                        value={draft.presenter_name}
                        onChange={(e) => set("presenter_name", e.target.value)}
                        aria-invalid={!!err("presenter_name")}
                      />
                      <FieldFoot error={err("presenter_name")} />
                    </div>
                    <div>
                      <Label htmlFor="abs_email">{c.presenterEmail} *</Label>
                      <Input
                        id="abs_email"
                        type="email"
                        autoComplete="email"
                        maxLength={255}
                        value={draft.presenter_email}
                        onChange={(e) => set("presenter_email", e.target.value)}
                        aria-invalid={!!err("presenter_email")}
                      />
                      <FieldFoot error={err("presenter_email")} />
                    </div>
                  </div>

                  {/* Honeypot: hidden from people, left empty by them. */}
                  <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                    <label htmlFor="website">Website</label>
                    <input
                      id="website"
                      name="website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                    />
                  </div>

                  <div>
                    <div className="flex items-start gap-3">
                      <Checkbox
                        id="abs_privacy"
                        checked={draft.privacy_accepted}
                        onCheckedChange={(v) => set("privacy_accepted", v === true)}
                        className="mt-0.5"
                        aria-invalid={!!err("privacy")}
                      />
                      <Label htmlFor="abs_privacy" className="text-sm font-normal leading-relaxed">
                        {c.privacyA}
                        <Link to="/privacy" target="_blank" rel="noopener" className="text-primary underline underline-offset-2">
                          {c.privacyLink}
                        </Link>
                        {c.privacyB} *
                      </Label>
                    </div>
                    <FieldFoot error={err("privacy")} />
                  </div>

                  {(submitError || (showErrors && invalid)) && (
                    <Alert variant="destructive">
                      <AlertDescription>{submitError ?? c.fixErrors}</AlertDescription>
                    </Alert>
                  )}

                  <Button
                    type="submit"
                    disabled={submit.isPending}
                    className="w-full gradient-brand border-0 text-white font-semibold shadow-brand"
                  >
                    {submit.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    {submit.isPending ? c.submitting : c.submit}
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      </section>
    </div>
  );
}

function NativeSelect(props: {
  id: string;
  value: string;
  placeholder: string;
  options: string[][];
  onChange: (value: string) => void;
}) {
  return (
    <select
      id={props.id}
      value={props.value}
      onChange={(e) => props.onChange(e.target.value)}
      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <option value="">{props.placeholder}</option>
      {props.options.map(([value, label]) => (
        <option key={value} value={value}>{label}</option>
      ))}
    </select>
  );
}

function FieldFoot(props: { error?: string; help?: string; count?: string; countOver?: boolean; countTestId?: string }) {
  if (!props.error && !props.help && !props.count) return null;
  return (
    <div className="mt-1 flex items-start justify-between gap-3 text-xs">
      <p className={props.error ? "text-destructive" : "text-muted-foreground"} role={props.error ? "alert" : undefined}>
        {props.error ?? props.help ?? ""}
      </p>
      {props.count && (
        <span
          data-testid={props.countTestId}
          className={`shrink-0 tabular-nums ${props.countOver ? "font-medium text-destructive" : "text-muted-foreground"}`}
        >
          {props.count}
        </span>
      )}
    </div>
  );
}
