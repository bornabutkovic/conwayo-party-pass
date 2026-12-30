import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, FileText, Loader2, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/hooks/useLanguage";
import { ConvwayoHeader } from "@/components/ConvwayoHeader";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  PROGRAM_FILES_BUCKET,
  ProgramPublicError,
  confirmTalkUpload,
  formatProgramDate,
  getTalkInfo,
  requestTalkUploadUrl,
  talkFileError,
} from "@/lib/programPublic";

const copy = {
  hr: {
    heading: "Predaja prezentacije",
    loading: "Učitavanje...",
    invalidTitle: "Poveznica nije ispravna",
    invalidDesc: "Provjerite poveznicu koju ste dobili ili se obratite organizatoru.",
    loadError: "Podatke nije moguće učitati. Pokušajte ponovno.",
    retry: "Pokušaj ponovno",
    speaker: "Predavač",
    deadline: "Rok za predaju",
    lastFile: "Zadnja predana datoteka",
    uploadedAt: "Predano",
    noFile: "Još nije predana nijedna datoteka.",
    allowed: "Dopušteno: PDF, PPT, PPTX, KEY, do 50 MB.",
    largeFileNote: "Ako je datoteka veća, komprimirajte slike ili je spremite kao PDF.",
    choose: "Odaberi datoteku",
    replace: "Zamijeni datoteku",
    replaceNote: "Do isteka roka možete predati novu datoteku; ona zamjenjuje prethodnu.",
    closed: "Predaja je zatvorena. Datoteku više nije moguće predati ni zamijeniti.",
    stepPrepare: "Priprema slanja...",
    stepUpload: "Slanje datoteke...",
    stepConfirm: "Potvrda predaje...",
    keepOpen: "Ne zatvarajte stranicu dok slanje ne završi.",
    success: "Datoteka je uspješno predana.",
    genericError: "Slanje nije uspjelo. Pokušajte ponovno.",
  },
  en: {
    heading: "Presentation upload",
    loading: "Loading...",
    invalidTitle: "This link is not valid",
    invalidDesc: "Check the link you received or contact the organizer.",
    loadError: "The details could not be loaded. Please try again.",
    retry: "Try again",
    speaker: "Speaker",
    deadline: "Upload deadline",
    lastFile: "Last uploaded file",
    uploadedAt: "Uploaded",
    noFile: "No file has been uploaded yet.",
    allowed: "Allowed: PDF, PPT, PPTX, KEY, up to 50 MB.",
    largeFileNote: "If your file is larger, compress the images or save it as PDF.",
    choose: "Choose file",
    replace: "Replace file",
    replaceNote: "Until the deadline you can upload a new file; it replaces the previous one.",
    closed: "Upload is closed. The file can no longer be uploaded or replaced.",
    stepPrepare: "Preparing upload...",
    stepUpload: "Uploading file...",
    stepConfirm: "Confirming upload...",
    keepOpen: "Keep this page open until the upload finishes.",
    success: "The file was uploaded successfully.",
    genericError: "Upload failed. Please try again.",
  },
};

type Step = "prepare" | "upload" | "confirm";

export default function TalkUpload() {
  const { token = "" } = useParams();
  const { lang } = useLanguage();
  const c = copy[lang];
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<Step | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [sendingName, setSendingName] = useState("");

  // Personal upload links must not be indexed.
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => {
      meta.remove();
    };
  }, []);

  const queryKey = ["program-public", "talk", token];
  const info = useQuery({
    queryKey,
    queryFn: () => getTalkInfo(token),
    enabled: token.length > 0,
    retry: (count, err) => !(err instanceof ProgramPublicError && err.status >= 400 && err.status < 500) && count < 2,
  });

  const upload = useMutation({
    mutationFn: async (file: File) => {
      setStep("prepare");
      const { path, upload_token } = await requestTalkUploadUrl(token, file);
      setStep("upload");
      const { error } = await supabase.storage
        .from(PROGRAM_FILES_BUCKET)
        .uploadToSignedUrl(path, upload_token, file);
      if (error) throw new ProgramPublicError(0, "");
      setStep("confirm");
      await confirmTalkUpload(token, path, file.name);
    },
    onSettled: () => {
      setStep(null);
      queryClient.invalidateQueries({ queryKey });
    },
  });

  const onPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || upload.isPending) return;
    upload.reset();
    const problem = talkFileError(file, lang);
    setFileError(problem);
    if (problem) return;
    setSendingName(file.name);
    upload.mutate(file);
  };

  const loadErr = info.error instanceof ProgramPublicError ? info.error : null;
  const invalid = !token || loadErr?.status === 404;
  const data = info.data;
  const uploadError = upload.isError
    ? (upload.error instanceof ProgramPublicError && upload.error.message) || c.genericError
    : null;
  const stepLabel = step === "prepare" ? c.stepPrepare : step === "upload" ? c.stepUpload : step === "confirm" ? c.stepConfirm : "";

  return (
    <div className="min-h-screen bg-background">
      <ConvwayoHeader />
      <section className="container mx-auto px-4 py-10 md:py-14">
        <div className="mx-auto max-w-xl">
          {!invalid && info.isLoading && (
            <Card>
              <CardContent className="flex items-center justify-center gap-2 py-10 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin" />
                <span className="text-sm">{c.loading}</span>
              </CardContent>
            </Card>
          )}

          {invalid && (
            <Card>
              <CardHeader>
                <CardTitle className="font-display">{c.invalidTitle}</CardTitle>
                <CardDescription role="alert">{c.invalidDesc}</CardDescription>
              </CardHeader>
            </Card>
          )}

          {!invalid && info.isError && (
            <Card>
              <CardHeader>
                <CardTitle className="font-display">{c.heading}</CardTitle>
                <CardDescription role="alert">{loadErr?.message || c.loadError}</CardDescription>
              </CardHeader>
              <CardContent>
                <Button onClick={() => info.refetch()}>{c.retry}</Button>
              </CardContent>
            </Card>
          )}

          {data && (
            <Card>
              <CardHeader>
                <p className="text-sm font-medium text-muted-foreground">{data.event_name}</p>
                <CardTitle className="font-display text-2xl">{c.heading}</CardTitle>
                {data.title && <CardDescription className="text-base text-foreground">{data.title}</CardDescription>}
              </CardHeader>
              <CardContent className="space-y-5">
                <dl className="grid gap-3 text-sm sm:grid-cols-2">
                  {data.speaker_name && (
                    <div>
                      <dt className="text-muted-foreground">{c.speaker}</dt>
                      <dd className="font-medium">{data.speaker_name}</dd>
                    </div>
                  )}
                  {formatProgramDate(data.deadline, lang) && (
                    <div>
                      <dt className="text-muted-foreground">{c.deadline}</dt>
                      <dd className="font-medium">{formatProgramDate(data.deadline, lang)}</dd>
                    </div>
                  )}
                </dl>

                <div className="rounded-lg border border-border/60 bg-muted/30 p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{c.lastFile}</p>
                  {data.file_name ? (
                    <div className="mt-2 flex items-start gap-3">
                      <FileText className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
                      <div className="min-w-0">
                        <p className="break-all font-medium" data-testid="talk-file-name">{data.file_name}</p>
                        {formatProgramDate(data.uploaded_at, lang) && (
                          <p className="text-xs text-muted-foreground">
                            {c.uploadedAt}: {formatProgramDate(data.uploaded_at, lang)}
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <p className="mt-2 text-sm text-muted-foreground">{c.noFile}</p>
                  )}
                </div>

                {data.closed ? (
                  <Alert>
                    <AlertDescription>{c.closed}</AlertDescription>
                  </Alert>
                ) : (
                  <div className="space-y-3">
                    <input
                      ref={inputRef}
                      type="file"
                      accept=".pdf,.ppt,.pptx,.key"
                      className="hidden"
                      onChange={onPick}
                      disabled={upload.isPending}
                    />
                    <Button
                      type="button"
                      onClick={() => inputRef.current?.click()}
                      disabled={upload.isPending}
                      className="w-full gradient-brand border-0 text-white font-semibold shadow-brand"
                    >
                      {upload.isPending ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Upload className="mr-2 h-4 w-4" />
                      )}
                      {upload.isPending ? stepLabel : data.file_name ? c.replace : c.choose}
                    </Button>
                    <p className="text-xs text-muted-foreground">
                      {c.allowed} {data.file_name ? c.replaceNote : ""}
                    </p>
                    <p className="text-xs text-muted-foreground">{c.largeFileNote}</p>

                    {upload.isPending && (
                      <div role="status" className="rounded-lg border border-border/60 p-3 text-sm">
                        <p className="break-all font-medium">{sendingName}</p>
                        <p className="text-muted-foreground">
                          {stepLabel} {c.keepOpen}
                        </p>
                      </div>
                    )}
                    {upload.isSuccess && (
                      <div role="status" className="flex items-center gap-2 text-sm font-medium text-primary">
                        <CheckCircle2 className="h-4 w-4" aria-hidden />
                        {c.success}
                      </div>
                    )}
                    {(fileError || uploadError) && (
                      <Alert variant="destructive">
                        <AlertDescription>{fileError ?? uploadError}</AlertDescription>
                      </Alert>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </section>
    </div>
  );
}
