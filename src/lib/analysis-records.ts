import type { ResumeAnalysis } from "@/types/analysis";

import { getMongoClient, getMongoDbName } from "./mongodb";

interface PersistAnalysisInput {
  jobDescription: string;
  targetRole: string;
  experienceLevel: string;
  resumeTextLength: number;
  fileUpload?: {
    fileId: string;
    objectKey: string;
    uploadMode: "single" | "multipart";
    mimeType: string;
    originalName: string;
    sizeBytes: number;
  } | null;
  analysis: ResumeAnalysis;
}

export async function persistAnalysisRecord(input: PersistAnalysisInput) {
  const client = await getMongoClient();
  const db = client.db(getMongoDbName());
  const collection = db.collection("analysis_records");

  await collection.insertOne({
    ...input,
    createdAt: new Date(),
  });
}
