
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomUUID } from "crypto";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { verifyToken } from "@/lib/auth";
import connectDB from "@/lib/db";
import User from "@/models/User";

export const runtime = "nodejs";

async function getAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("khone-token")?.value;

  if (!token) return null;

  try {
    const payload = await verifyToken(token);
    await connectDB();

    const user = await User.findById(payload.userId)
      .select("_id role status")
      .lean();

    if (!user || user.status !== "active" || user.role !== "admin") {
      return null;
    }

    return user;
  } catch {
    return null;
  }
}

const s3 = new S3Client({
  region: process.env.ARVAN_REGION,
  endpoint: process.env.ARVAN_ENDPOINT,
  forcePathStyle: true,
  credentials: {
    accessKeyId: process.env.ARVAN_ACCESS_KEY,
    secretAccessKey: process.env.ARVAN_SECRET_KEY,
  },
});

const allowedTypes = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

export async function POST(request) {
  try {
    const admin = await getAdmin();

    if (!admin) {
      return NextResponse.json(
        { success: false, message: "دسترسی غیرمجاز است." },
        { status: 403 }
      );
    }

    if (
      !process.env.ARVAN_BUCKET ||
      !process.env.ARVAN_REGION ||
      !process.env.ARVAN_ENDPOINT ||
      !process.env.ARVAN_ACCESS_KEY ||
      !process.env.ARVAN_SECRET_KEY
    ) {
      return NextResponse.json(
        { success: false, message: "تنظیمات فضای ابری ناقص است." },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("image");

    if (!file || typeof file.arrayBuffer !== "function") {
      return NextResponse.json(
        { success: false, message: "فایل تصویر ارسال نشده است." },
        { status: 400 }
      );
    }

    if (!allowedTypes[file.type]) {
      return NextResponse.json(
        { success: false, message: "فرمت تصویر مجاز نیست." },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { success: false, message: "حجم تصویر باید کمتر از ۵ مگابایت باشد." },
        { status: 400 }
      );
    }

    const extension = allowedTypes[file.type];
    const key = `products/${randomUUID()}.${extension}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    await s3.send(
      new PutObjectCommand({
        Bucket: process.env.ARVAN_BUCKET,
        Key: key,
        Body: buffer,
        ContentType: file.type,
        CacheControl: "public, max-age=31536000, immutable",
      })
    );

    const endpoint = process.env.ARVAN_ENDPOINT.replace(/\/$/, "");
    const imageUrl = `${endpoint}/${process.env.ARVAN_BUCKET}/${key}`;

    return NextResponse.json({
      success: true,
      image: imageUrl,
    });
  } catch (error) {
    console.error("Product image upload error:", error);

    return NextResponse.json(
      { success: false, message: "آپلود تصویر ناموفق بود." },
      { status: 500 }
    );
  }
}
