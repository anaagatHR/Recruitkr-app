import * as DocumentPicker from "expo-document-picker";

export const MAX_RESUME_BYTES = 5 * 1024 * 1024;

/**
 * Let the candidate choose a PDF. Returns { file } or { error: i18nKey } or
 * null when they cancel. Size and type are checked here so the candidate hears
 * about a wrong file before waiting for an upload.
 */
export async function pickPdf() {
  const res = await DocumentPicker.getDocumentAsync({
    type: "application/pdf",
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (res.canceled || !res.assets?.length) return null;
  const file = res.assets[0];
  const isPdf = (file.mimeType || "").includes("pdf") || /\.pdf$/i.test(file.name || "");
  if (!isPdf) return { error: "resume.notPdf" };
  if (file.size && file.size > MAX_RESUME_BYTES) return { error: "resume.tooBig" };
  return { file: { ...file, mimeType: "application/pdf" } };
}

/** Any document or image to send in chat (server accepts images, PDF, audio). */
export async function pickAttachment() {
  const res = await DocumentPicker.getDocumentAsync({
    type: ["application/pdf", "image/*"],
    copyToCacheDirectory: true,
  });
  if (res.canceled || !res.assets?.length) return null;
  const file = res.assets[0];
  if (file.size && file.size > MAX_RESUME_BYTES) return { error: "resume.tooBig" };
  return { file };
}
