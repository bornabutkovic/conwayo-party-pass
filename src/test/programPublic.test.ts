import { describe, it, expect } from "vitest";
import { talkFileError, abstractErrors, TALK_FILE_MAX_BYTES, type AbstractDraft } from "@/lib/programPublic";

const MB = 1024 * 1024;

describe("presentation upload rules", () => {
  it("allows pdf, ppt, pptx and key up to 200 MB", () => {
    for (const name of ["a.pdf", "a.ppt", "a.PPTX", "talk.final.key"]) {
      expect(talkFileError({ name, size: 5 * MB }, "hr")).toBeNull();
    }
    expect(talkFileError({ name: "a.pdf", size: 200 * MB }, "hr")).toBeNull();
    expect(TALK_FILE_MAX_BYTES).toBe(200 * MB);
  });

  it("rejects other file types and files over 200 MB", () => {
    expect(talkFileError({ name: "a.docx", size: MB }, "hr")).not.toBeNull();
    expect(talkFileError({ name: "pdf", size: MB }, "en")).not.toBeNull();
    expect(talkFileError({ name: "a.pdf", size: 200 * MB + 1 }, "en")).not.toBeNull();
  });
});

describe("abstract submission rules", () => {
  const ok: AbstractDraft = {
    title: "Naslov",
    authors: "A. Autor, KBC",
    body: "Tekst",
    presentation_type: "oral",
    presenter_name: "Ana Autor",
    presenter_email: "ana@example.com",
    privacy_accepted: true,
  };

  it("accepts a complete abstract within the limits", () => {
    expect(abstractErrors(ok, 2500, "hr")).toEqual({});
    expect(abstractErrors({ ...ok, title: "x".repeat(300), authors: "x".repeat(1000), body: "x".repeat(2500) }, 2500, "hr")).toEqual({});
  });

  it("enforces title 300, authors 1000 and the event's text limit", () => {
    const e = abstractErrors({ ...ok, title: "x".repeat(301), authors: "x".repeat(1001), body: "x".repeat(2501) }, 2500, "hr");
    expect(Object.keys(e).sort()).toEqual(["authors", "body", "title"]);
  });

  it("requires the privacy statement, a presentation type and a valid presenter e-mail", () => {
    const e = abstractErrors({ ...ok, privacy_accepted: false, presentation_type: "", presenter_email: "ana@" }, 2500, "en");
    expect(Object.keys(e).sort()).toEqual(["presentation_type", "presenter_email", "privacy"]);
  });
});
