
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { randomUUID } from "node:crypto";

const arvan = new S3Client({
  region: "ir-thr-at1",
  endpoint: process.env.ARVAN_ENDPOINT,
  credentials: {
    accessKeyId: process.env.ARVAN_ACCESS_KEY,
    secretAccessKey: process.env.ARVAN_SECRET_KEY,
  },
  forcePathStyle: true,
});

export async function uploadCategoryImage(file) {
  const buffer = Buffer.from(await file.arrayBuffer());

  const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const key = `categories/${randomUUID()}.${extension}`;

  await arvan.send(
    new PutObjectCommand({
      Bucket: process.env.ARVAN_BUCKET,
      Key: key,
      Body: buffer,
      ContentType: file.type,
    })
  );

  return `${process.env.ARVAN_PUBLIC_BASE_URL.replace(/\/$/, "")}/${key}`;
}
