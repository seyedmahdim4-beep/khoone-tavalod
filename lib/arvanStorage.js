import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

export const arvanS3 = new S3Client({
  region: process.env.ARVAN_REGION,
  endpoint: process.env.ARVAN_ENDPOINT,
  forcePathStyle: true,
  credentials: {
    accessKeyId: process.env.ARVAN_ACCESS_KEY,
    secretAccessKey: process.env.ARVAN_SECRET_KEY,
  },
});

export async function uploadAnnouncementImage(file) {
  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

  if (!allowedTypes.includes(file.type)) {
    throw new Error("فرمت تصویر مجاز نیست");
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error("حجم تصویر نباید بیشتر از ۵ مگابایت باشد");
  }

  const extension = file.type.split("/")[1].replace("jpeg", "jpg");
  const key = `announcements/${crypto.randomUUID()}.${extension}`;

  await arvanS3.send(
    new PutObjectCommand({
      Bucket: process.env.ARVAN_BUCKET,
      Key: key,
      Body: Buffer.from(await file.arrayBuffer()),
      ContentType: file.type,
    })
  );

  const baseUrl = process.env.ARVAN_PUBLIC_BASE_URL.replace(/\/$/, "");

  return `${baseUrl}/${key}`;
}