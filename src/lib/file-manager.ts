type UploadMode = "single" | "multipart";

interface InitiateSingleResponse {
  fileId: string;
  objectKey: string;
  uploadMode: "single";
  presignedUrl: string;
  headers?: Record<string, string>;
}

interface InitiateMultipartResponse {
  fileId: string;
  objectKey: string;
  uploadMode: "multipart";
  uploadId: string;
  partSizeBytes: number;
  partCount: number;
}

type InitiateResponse = InitiateSingleResponse | InitiateMultipartResponse;

interface UploadResumeToFileManagerInput {
  file: File;
  resourceType?: string;
  resourceId?: string;
  folderId?: string;
}

function isMongoObjectId(value: string) {
  return /^[a-f0-9]{24}$/i.test(value);
}

function formatFileManagerErrorBody(body: unknown) {
  if (!body || typeof body !== "object") {
    return null;
  }

  const record = body as Record<string, unknown>;
  const message = record.message;
  const errors = record.errors;

  if (Array.isArray(errors) && errors.length) {
    try {
      return `${typeof message === "string" ? `${message}: ` : ""}${JSON.stringify(errors)}`;
    } catch {
      return typeof message === "string" ? message : "Validation failed";
    }
  }

  if (typeof message === "string") {
    return message;
  }

  if (typeof record.error === "string") {
    return record.error;
  }

  return null;
}

function getFileManagerBaseUrl() {
  return (
    process.env.FILE_MANAGER_BASE_URL ||
    process.env.FILE_MANAGEMENT_API_URL ||
    "http://localhost:3001/api"
  );
}

function getAuthHeaders() {
  const apiKey =
    process.env.FILE_MANAGER_API_KEY || process.env.FILE_MANAGEMENT_API_KEY;
  if (apiKey) {
    return { "X-Api-Key": apiKey } as Record<string, string>;
  }
  throw new Error(
    "Missing file manager API key. Set FILE_MANAGER_API_KEY or FILE_MANAGEMENT_API_KEY.",
  );
}

async function parseJsonResponse<T>(response: Response): Promise<T> {
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const formatted = formatFileManagerErrorBody(body);
    const message = formatted ?? `HTTP ${response.status}`;
    throw new Error(`File manager API error: ${message}`);
  }
  return body as T;
}

async function initiateUpload(
  file: File,
  resourceType: string,
  resourceId: string,
  folderId?: string,
) {
  const payload = {
    originalName: file.name,
    sizeBytes: file.size,
    mimeType: file.type || "application/octet-stream",
    resourceType,
    resourceId,
    ...(folderId ? { folderId } : {}),
  };

  const response = await fetch(
    `${getFileManagerBaseUrl()}/files/upload/initiate`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeaders(),
      },
      body: JSON.stringify(payload),
    },
  );
  return parseJsonResponse<InitiateResponse>(response);
}

async function uploadSingle(file: File, initiate: InitiateSingleResponse) {
  const arrayBuffer = await file.arrayBuffer();
  const uploadResponse = await fetch(initiate.presignedUrl, {
    method: "PUT",
    headers: initiate.headers ?? {
      "Content-Type": file.type || "application/octet-stream",
    },
    body: Buffer.from(arrayBuffer),
  });
  if (!uploadResponse.ok) {
    throw new Error("Failed to upload file bytes to storage.");
  }
}

async function uploadMultipart(file: File, initiate: InitiateMultipartResponse) {
  const buffer = Buffer.from(await file.arrayBuffer());
  const parts: Array<{ partNumber: number; etag: string }> = [];

  for (let partNumber = 1; partNumber <= initiate.partCount; partNumber += 1) {
    const start = (partNumber - 1) * initiate.partSizeBytes;
    const end = Math.min(start + initiate.partSizeBytes, buffer.length);
    const chunk = buffer.subarray(start, end);

    const partUrlResponse = await fetch(
      `${getFileManagerBaseUrl()}/files/upload/part-url`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ fileId: initiate.fileId, partNumber }),
      },
    );
    const partUrl = await parseJsonResponse<{ url: string }>(partUrlResponse);

    const putResponse = await fetch(partUrl.url, {
      method: "PUT",
      body: chunk,
    });
    if (!putResponse.ok) {
      throw new Error(`Failed to upload multipart chunk ${partNumber}.`);
    }
    const etag = putResponse.headers.get("etag");
    if (!etag) {
      throw new Error(`Missing ETag for multipart chunk ${partNumber}.`);
    }
    parts.push({ partNumber, etag });
  }

  const completeResponse = await fetch(
    `${getFileManagerBaseUrl()}/files/upload/complete`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeaders(),
      },
      body: JSON.stringify({ fileId: initiate.fileId, parts }),
    },
  );
  await parseJsonResponse(completeResponse);
}

async function completeSingle(fileId: string) {
  const response = await fetch(`${getFileManagerBaseUrl()}/files/upload/complete`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify({ fileId }),
  });
  await parseJsonResponse(response);
}

export async function uploadResumeToFileManager({
  file,
  resourceType,
  resourceId,
  folderId,
}: UploadResumeToFileManagerInput) {
  const resolvedResourceType =
    resourceType || process.env.FILE_MANAGER_RESOURCE_TYPE || "resume";
  const resolvedResourceId =
    resourceId || process.env.FILE_MANAGER_RESOURCE_ID || "";

  if (!resolvedResourceId) {
    throw new Error(
      "Missing FILE_MANAGER_RESOURCE_ID (Mongo ObjectId) for file upload scope.",
    );
  }

  if (!isMongoObjectId(resolvedResourceId)) {
    throw new Error(
      "FILE_MANAGER_RESOURCE_ID must be a 24-character hex MongoDB ObjectId (e.g. 507f1f77bcf86cd799439011).",
    );
  }

  if (folderId && !isMongoObjectId(folderId)) {
    throw new Error(
      "folderId must be a 24-character hex MongoDB ObjectId when provided.",
    );
  }

  const initiated = await initiateUpload(
    file,
    resolvedResourceType,
    resolvedResourceId,
    folderId,
  );

  if (initiated.uploadMode === "single") {
    await uploadSingle(file, initiated);
    await completeSingle(initiated.fileId);
  } else {
    await uploadMultipart(file, initiated);
  }

  return {
    fileId: initiated.fileId,
    objectKey: initiated.objectKey,
    uploadMode: initiated.uploadMode as UploadMode,
    originalName: file.name,
    mimeType: file.type || "application/octet-stream",
    sizeBytes: file.size,
    resourceType: resolvedResourceType,
    resourceId: resolvedResourceId,
  };
}
