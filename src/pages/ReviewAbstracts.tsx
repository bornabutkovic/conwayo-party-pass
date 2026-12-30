import { useState } from "react";
import { useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Loader2 } from "lucide-react";
import { ConvwayoHeader } from "@/components/ConvwayoHeader";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatProgramDate } from "@/lib/programPublic";
import { ReviewError, getReviews, saveReview, type Recommendation, type ReviewItem } from "@/lib/programReview";

const copy = {
  hr: {
    heading: "Recenzija sažetaka",
    deadline: "Rok:",
    closed: "Rok za recenzije je prošao. Hvala.",
    empty: "Trenutno vam nije dodijeljen nijedan sažetak.",
    progress: "Ocijenjeno",
    score: "Ocjena (1 najslabije, 5 najbolje)",
    recommendation: "Preporuka",
    oral: "Usmeno izlaganje",
    poster: "Poster",
    reject: "Odbiti",
    comment: "Komentar za organizatora",
    conflict: "Ne mogu ocijeniti ovaj sažetak (sukob interesa)",
    save: "Spremi recenziju",
    saved: "Spremljeno",
    missing: "Odaberite ocjenu i preporuku.",
    error: "Spremanje nije uspjelo. Pokušajte ponovno.",
    loadError: "Poveznica nije valjana ili podatke nije moguće učitati.",
    prefers: "Autor želi:",
  },
  en: {
    heading: "Abstract review",
    deadline: "Deadline:",
    closed: "The review deadline has passed. Thank you.",
    empty: "No abstracts are assigned to you at the moment.",
    progress: "Reviewed",
    score: "Score (1 lowest, 5 best)",
    recommendation: "Recommendation",
    oral: "Oral presentation",
    poster: "Poster",
    reject: "Reject",
    comment: "Comment for the organiser",
    conflict: "I cannot review this abstract (conflict of interest)",
    save: "Save review",
    saved: "Saved",
    missing: "Choose a score and a recommendation.",
    error: "Saving failed. Please try again.",
    loadError: "The link is not valid or the details could not be loaded.",
    prefers: "Author prefers:",
  },
};

export default function ReviewAbstracts() {
  const { token = "" } = useParams();
  const query = useQuery({
    queryKey: ["program-review", token],
    queryFn: () => getReviews(token),
    retry: (count, err) => !(err instanceof ReviewError && err.status < 500) && count < 2,
    refetchOnWindowFocus: false,
  });
  const data = query.data;
  const c = copy[data?.lang ?? "hr"];
  const done = data?.items.filter((i) => i.submitted_at).length ?? 0;

  return (
    <div className="min-h-screen bg-background">
      <ConvwayoHeader />
      <section className="container mx-auto px-4 py-10">
        <div className="mx-auto max-w-3xl space-y-5">
          {query.isLoading && <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />}
          {query.isError && !data && (
            <Alert variant="destructive">
              <AlertDescription>{c.loadError}</AlertDescription>
            </Alert>
          )}
          {data && (
            <>
              <div>
                <p className="text-sm font-medium text-muted-foreground">{data.event_name}</p>
                <h1 className="font-display text-2xl font-semibold">{c.heading}</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  {data.reviewer_name}
                  {data.deadline && ` · ${c.deadline} ${formatProgramDate(data.deadline, data.lang)}`}
                  {data.items.length > 0 && ` · ${c.progress} ${done} / ${data.items.length}`}
                </p>
              </div>
              {data.closed && (
                <Alert>
                  <AlertDescription>{c.closed}</AlertDescription>
                </Alert>
              )}
              {!data.closed && data.items.length === 0 && <p className="text-sm text-muted-foreground">{c.empty}</p>}
              {data.items.map((item) => (
                <ReviewCard key={item.id} item={item} token={token} c={c} />
              ))}
            </>
          )}
        </div>
      </section>
    </div>
  );
}

function ReviewCard({ item, token, c }: { item: ReviewItem; token: string; c: (typeof copy)["hr"] }) {
  const client = useQueryClient();
  const [score, setScore] = useState<number | null>(item.score);
  const [recommendation, setRecommendation] = useState<Recommendation | null>(item.recommendation);
  const [comment, setComment] = useState(item.comment ?? "");
  const [conflict, setConflict] = useState(item.conflict);
  const [dirty, setDirty] = useState(false);
  const [missing, setMissing] = useState(false);

  const save = useMutation({
    mutationFn: () => saveReview(token, { review_id: item.id, score, recommendation, comment, conflict }),
    onSuccess: () => {
      setDirty(false);
      client.invalidateQueries({ queryKey: ["program-review", token] });
    },
  });
  const change = (fn: () => void) => {
    fn();
    setDirty(true);
    setMissing(false);
    save.reset();
  };
  const submit = () => {
    if (!conflict && (!score || !recommendation)) return setMissing(true);
    save.mutate();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-display text-lg leading-snug">{item.title}</CardTitle>
        <CardDescription>
          {[item.section, item.topic, `${c.prefers} ${item.presentation_type === "poster" ? c.poster : c.oral}`].filter(Boolean).join(" · ")}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="max-h-96 overflow-y-auto whitespace-pre-wrap break-words rounded-md border bg-muted/30 p-4 text-sm leading-relaxed">
          {item.body}
        </div>
        <div className="flex items-center gap-3">
          <Checkbox id={`conflict-${item.id}`} checked={conflict} onCheckedChange={(v) => change(() => setConflict(v === true))} />
          <Label htmlFor={`conflict-${item.id}`} className="font-normal">{c.conflict}</Label>
        </div>
        {!conflict && (
          <>
            <Choice
              label={c.score}
              value={score}
              options={[1, 2, 3, 4, 5].map((n) => [n, String(n)])}
              onChange={(v) => change(() => setScore(v))}
            />
            <Choice
              label={c.recommendation}
              value={recommendation}
              options={[["oral", c.oral], ["poster", c.poster], ["reject", c.reject]]}
              onChange={(v) => change(() => setRecommendation(v))}
            />
          </>
        )}
        <div>
          <Label htmlFor={`comment-${item.id}`}>{c.comment}</Label>
          <Textarea id={`comment-${item.id}`} rows={3} maxLength={4000} value={comment} onChange={(e) => change(() => setComment(e.target.value))} />
        </div>
        {missing && <p role="alert" className="text-sm text-destructive">{c.missing}</p>}
        {save.isError && (
          <p role="alert" className="text-sm text-destructive">
            {(save.error instanceof ReviewError && save.error.message) || c.error}
          </p>
        )}
        <div className="flex items-center gap-3">
          <Button onClick={submit} disabled={save.isPending}>
            {save.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {c.save}
          </Button>
          {item.submitted_at && !dirty && (
            <span className="flex items-center gap-1 text-sm text-muted-foreground">
              <CheckCircle2 className="h-4 w-4" />
              {c.saved}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function Choice<T extends string | number>(props: {
  label: string;
  value: T | null;
  options: [T, string][];
  onChange: (value: T) => void;
}) {
  return (
    <div>
      <p className="mb-1.5 text-sm font-medium">{props.label}</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label={props.label}>
        {props.options.map(([value, label]) => (
          <Button
            key={value}
            type="button"
            size="sm"
            variant={props.value === value ? "default" : "outline"}
            aria-pressed={props.value === value}
            onClick={() => props.onChange(value)}
          >
            {label}
          </Button>
        ))}
      </div>
    </div>
  );
}
