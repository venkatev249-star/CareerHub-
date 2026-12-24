import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import crypto from "crypto";
import path from "path";
import fs from "fs/promises";

export type UploadKind = "resume" | "avatar" | "logo" | "banner";

const MAX_RESUME_BYTES = 5 * 1024 * 1024; // 5MB
const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2MB

const RESUME_MIMES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

const RESUME_EXTS = new Set([".pdf", ".doc", ".docx"]);

const IMAGE_MIMES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

const IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp"]);

export interface StoredFile {
  key: string;
  url: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
}

function getLocalRoot(): string {
  return path.join(process.cwd(), "storage", "uploads");
}

function getS3Client(): S3Client {
  return new S3Client({
    region: process.env.S3_REGION || "us-east-1",
    endpoint: process.env.S3_ENDPOINT || undefined,
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID || "",
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || "",
    },
    forcePathStyle: Boolean(process.env.S3_ENDPOINT),
  });
}

function hasMagicBytes(buffer: Buffer, ext: string): boolean {
  if (buffer.length < 4) return false;
  if (ext === ".pdf") {
    return buffer.subarray(0, 4).toString("ascii") === "%PDF";
  }
  if (ext === ".docx") {
    // ZIP signature PK\x03\x04
    return buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04;
  }
  if (ext === ".doc") {
    // OLE CFB signature D0 CF 11 E0
    return buffer[0] === 0xd0 && buffer[1] === 0xcf && buffer[2] === 0x11 && buffer[3] === 0xe0;
  }
  if (ext === ".png") {
    return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  }
  if (ext === ".jpg" || ext === ".jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (ext === ".webp") {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

export function validateUploadFile(file: File, kind: UploadKind, buffer: Buffer): { ext: string; mime: string } {
  const originalName = path.basename(file.name || "file");
  const ext = path.extname(originalName).toLowerCase();
  const mime = (file.type || "").toLowerCase();

  if (kind === "resume") {
    if (!RESUME_EXTS.has(ext) || (mime && !RESUME_MIMES.has(mime))) {
      throw new Error("Only PDF, DOC, and DOCX resume files are allowed.");
    }
    if (file.size > MAX_RESUME_BYTES) {
      throw new Error("Resume file size must be 5 MB or less.");
    }
    if (!hasMagicBytes(buffer, ext)) {
      throw new Error("Invalid resume file content. Please upload a genuine PDF, DOC, or DOCX file.");
    }
    const resolvedMime =
      ext === ".pdf"
        ? "application/pdf"
        : ext === ".docx"
        ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        : "application/msword";
    return { ext, mime: resolvedMime };
  }

  if (!IMAGE_EXTS.has(ext) || (mime && !IMAGE_MIMES.has(mime))) {
    throw new Error("Only PNG, JPG, JPEG, and WEBP image files are allowed.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error("Image file size must be 2 MB or less.");
  }
  if (!hasMagicBytes(buffer, ext)) {
    throw new Error("Invalid image file content.");
  }
  const resolvedMime = ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
  return { ext, mime: resolvedMime };
}

export async function uploadFile(file: File, kind: UploadKind, ownerId: string): Promise<StoredFile> {
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const { ext, mime } = validateUploadFile(file, kind, buffer);

  const safeOwner = ownerId.replace(/[^a-zA-Z0-9_-]/g, "");
  const randomId = crypto.randomBytes(12).toString("hex");
  const folder = kind === "resume" ? "resumes" : kind === "avatar" ? "avatars" : "companies";
  const key = `${folder}/${safeOwner}-${randomId}${ext}`;
  const cleanName = path.basename(file.name).replace(/[^\w.\-\s()]/g, "_").slice(0, 120);

  const provider = (process.env.STORAGE_PROVIDER || "local").toLowerCase();

  if (provider === "s3" && process.env.S3_BUCKET && process.env.S3_ACCESS_KEY_ID) {
    const client = getS3Client();
    await client.send(
      new PutObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: key,
        Body: buffer,
        ContentType: mime,
        ContentDisposition: kind === "resume" ? `attachment; filename="${cleanName}"` : "inline",
      })
    );
    const url =
      kind !== "resume" && process.env.S3_PUBLIC_URL
        ? `${process.env.S3_PUBLIC_URL.replace(/\/$/, "")}/${key}`
        : `/api/files/${key}`;
    return { key, url, fileName: cleanName, mimeType: mime, fileSize: buffer.length };
  }

  if (
    provider === "cloudinary" &&
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  ) {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const publicId = `careerhub/${folder}/${safeOwner}-${randomId}`;
    const paramsToSign = `public_id=${publicId}&timestamp=${timestamp}${process.env.CLOUDINARY_API_SECRET}`;
    const signature = crypto.createHash("sha1").update(paramsToSign).digest("hex");

    const form = new FormData();
    form.append("file", new Blob([buffer], { type: mime }), cleanName);
    form.append("api_key", process.env.CLOUDINARY_API_KEY);
    form.append("timestamp", timestamp);
    form.append("public_id", publicId);
    form.append("signature", signature);

    const resourceType = kind === "resume" ? "raw" : "image";
    const resp = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`, {
      method: "POST",
      body: form,
    });
    if (!resp.ok) {
      throw new Error("Cloud storage upload failed.");
    }
    const data = await resp.json();
    return {
      key: data.public_id || key,
      url: data.secure_url,
      fileName: cleanName,
      mimeType: mime,
      fileSize: buffer.length,
    };
  }

  // Local secure disk storage (default for dev / single-node demos)
  const destPath = path.join(getLocalRoot(), key);
  await fs.mkdir(path.dirname(destPath), { recursive: true });
  await fs.writeFile(destPath, buffer);

  return {
    key,
    url: `/api/files/${key}`,
    fileName: cleanName,
    mimeType: mime,
    fileSize: buffer.length,
  };
}

export async function readStoredFile(key: string): Promise<{ buffer: Buffer; mimeType: string } | null> {
  // Prevent path traversal
  const normalized = path.posix.normalize(key).replace(/^(\.\.(\/|\\|$))+/, "");
  if (normalized.includes("..") || !/^(resumes|avatars|companies)\/[a-zA-Z0-9._-]+$/.test(normalized)) {
    return null;
  }

  const provider = (process.env.STORAGE_PROVIDER || "local").toLowerCase();
  if (provider === "s3" && process.env.S3_BUCKET && process.env.S3_ACCESS_KEY_ID) {
    try {
      const client = getS3Client();
      const out = await client.send(
        new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: normalized })
      );
      if (!out.Body) return null;
      const bytes = await out.Body.transformToByteArray();
      return {
        buffer: Buffer.from(bytes),
        mimeType: out.ContentType || guessMime(normalized),
      };
    } catch {
      return null;
    }
  }

  const filePath = path.join(getLocalRoot(), normalized);
  try {
    const buffer = await fs.readFile(filePath);
    return { buffer, mimeType: guessMime(normalized) };
  } catch {
    return null;
  }
}

export async function deleteStoredFile(key?: string | null): Promise<void> {
  if (!key) return;
  const normalized = path.posix.normalize(key);
  if (normalized.includes("..")) return;

  const provider = (process.env.STORAGE_PROVIDER || "local").toLowerCase();
  if (provider === "s3" && process.env.S3_BUCKET && process.env.S3_ACCESS_KEY_ID) {
    try {
      const client = getS3Client();
      await client.send(new DeleteObjectCommand({ Bucket: process.env.S3_BUCKET, Key: normalized }));
    } catch {
      // ignore missing file
    }
    return;
  }

  if (/^(resumes|avatars|companies)\/[a-zA-Z0-9._-]+$/.test(normalized)) {
    const filePath = path.join(getLocalRoot(), normalized);
    await fs.unlink(filePath).catch(() => undefined);
  }
}

function guessMime(key: string): string {
  const ext = path.extname(key).toLowerCase();
  switch (ext) {
    case ".pdf":
      return "application/pdf";
    case ".doc":
      return "application/msword";
    case ".docx":
      return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    case ".png":
      return "image/png";
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".webp":
      return "image/webp";
    default:
      return "application/octet-stream";
  }
}
