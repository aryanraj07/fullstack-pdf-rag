export interface DocumentUploadResponse {
  document_id: string;
  message?: string;
  status?: string;
}

export interface DocumentUploadPayload {
  file: File;
}
