// MAKUTANONI_PHOTO_RETRY_DECISION_V1
export function shouldUploadPhoto(
  uploadId: string,
  serverIds: ReadonlySet<string>
): boolean {
  return !serverIds.has(uploadId.toLowerCase());
}
