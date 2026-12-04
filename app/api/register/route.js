
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";
import connectDB from "@/lib/db";
import User from "@/models/User";

const redis = Redis.fromEnv();

const phoneLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, "15 m"),
  prefix: "register:phone",
});

const ipLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(20, "15 m"),
  prefix: "register:ip",
});

export async function POST(request) {
  try {
    const body = await request.json();

    const storeName =
      typeof body.storeName === "string" ? body.storeName.trim() : "";
    const phone =
      typeof body.phone === "string" ? body.phone.trim() : "";
    const province =
      typeof body.province === "string" ? body.province.trim() : "";
    const city =
      typeof body.city === "string" ? body.city.trim() : "";
    const address =
      typeof body.address === "string" ? body.address.trim() : "";
    const password = body.password;

    if (!/^09\d{9}$/.test(phone)) {
      return NextResponse.json(
        { message: "شماره موبایل معتبر نیست." },
        { status: 400 }
      );
    }

    const ip = request.headers.get("x-real-ip");

    const limits = await Promise.all([
      phoneLimiter.limit(phone),
      ...(ip ? [ipLimiter.limit(ip)] : []),
    ]);

    if (limits.some((result) => !result.success)) {
      const reset = Math.max(...limits.map((result) => result.reset));
      const retryAfter = Math.max(
        1,
        Math.ceil((reset - Date.now()) / 1000)
      );

      return NextResponse.json(
        { message: "تعداد تلاش‌های ثبت‌نام بیش از حد مجاز است. کمی بعد دوباره تلاش کنید." },
        {
          status: 429,
          headers: { "Retry-After": String(retryAfter) },
        }
      );
    }

    if (
      !storeName ||
      !province ||
      !city ||
      !address ||
      typeof password !== "string" ||
      password.length < 8 ||
      password.length > 128
    ) {
      return NextResponse.json(
        { message: "اطلاعات ثبت‌نام معتبر نیست یا کامل نیست." },
        { status: 400 }
      );
    }

    await connectDB();

    const existingUser = await User.findOne({ phone });

    if (existingUser) {
      return NextResponse.json(
        { message: "این شماره قبلاً ثبت شده است." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await User.create({
      storeName,
      phone,
      province,
      city,
      address,
      passwordHash,
      status: "active",
    });

    return NextResponse.json(
      { success: true, message: "ثبت‌نام با موفقیت انجام شد." },
      { status: 201 }
    );
  } catch (error) {
    if (error.code === 11000) {
      return NextResponse.json(
        { message: "این شماره قبلاً ثبت شده است." },
        { status: 409 }
      );
    }

    console.error("Register error:", error);

    return NextResponse.json(
      { message: "خطا در ثبت‌نام." },
      { status: 500 }
    );
  }
}
