
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";
import connectDB from "@/lib/db";
import User from "@/models/User";
import { createToken } from "@/lib/auth";

const redis = Redis.fromEnv();

const phoneLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, "15 m"),
  prefix: "login:phone",
});

const ipLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(20, "15 m"),
  prefix: "login:ip",
});

export async function POST(request) {
  try {
    const { phone, password } = await request.json();

    if (
      !/^09\d{9}$/.test(phone || "") ||
      typeof password !== "string" ||
      !password ||
      password.length > 128
    ) {
      return NextResponse.json(
        { message: "شماره موبایل یا رمز عبور نامعتبر است." },
        { status: 400 }
      );
    }

    const ip =
      request.headers.get("x-real-ip") ||
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();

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
        { message: "تعداد تلاش‌های ورود بیش از حد مجاز است. کمی بعد دوباره تلاش کنید." },
        {
          status: 429,
          headers: { "Retry-After": String(retryAfter) },
        }
      );
    }

    await connectDB();

    const user = await User.findOne({ phone }).select("+passwordHash");

    if (!user || user.status !== "active") {
      return NextResponse.json(
        { message: "شماره موبایل یا رمز عبور اشتباه است." },
        { status: 401 }
      );
    }

    const validPassword = await bcrypt.compare(
      password,
      user.passwordHash
    );

    if (!validPassword) {
      return NextResponse.json(
        { message: "شماره موبایل یا رمز عبور اشتباه است." },
        { status: 401 }
      );
    }

    const token = await createToken(user);

    const response = NextResponse.json({
      success: true,
      message: "ورود موفقیت‌آمیز بود.",
      user: {
        storeName: user.storeName,
        phone: user.phone,
      },
    });

    response.cookies.set("khone-token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.error("Login error:", error);

    return NextResponse.json(
      { message: "خطا در ورود به حساب." },
      { status: 500 }
    );
  }
}
