import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import {
  Package,
  ShoppingBag,
  Users,
  TicketPercent,
  Megaphone,
  ArrowLeft,
  TrendingUp,
  LayoutDashboard,
  ClipboardCheck,
  Boxes,
  Sparkles,
  ChevronLeft,
  Tags,
  StickyNote,
  Wallet,
  Phone,
} from "lucide-react";

import connectDB from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import User from "@/models/User";
import Product from "@/models/Product";
import Order from "@/models/Order";
import Coupon from "@/models/Coupon";
import Announcement from "@/models/Announcement";

export const dynamic = "force-dynamic";

async function getAdminStats() {
  await connectDB();

  const [
    productsCount,
    customersCount,
    uncheckedOrdersCount,
    couponsCount,
    announcementsCount,
    lowStockCount,
  ] = await Promise.all([
    Product.countDocuments({ isActive: true }),
    User.countDocuments({ role: "customer", status: "active" }),
    Order.countDocuments({
      status: { $in: ["pending", "processing"] },
    }),
    Coupon.countDocuments({ isActive: true }),
    Announcement.countDocuments({ isActive: true }),
    Product.countDocuments({
      isActive: true,
      stock: { $gt: 0, $lte: 5 },
    }),
  ]);

  return {
    productsCount,
    customersCount,
    uncheckedOrdersCount,
    couponsCount,
    announcementsCount,
    lowStockCount,
  };
}

function StatCard({
  title,
  value,
  icon: Icon,
  color,
  description,
  href,
  accent,
}) {
  const content = (
    <div className="group relative h-full overflow-hidden rounded-3xl border border-white/80 bg-white p-5 shadow-[0_8px_30px_rgba(30,41,59,0.04)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_16px_40px_rgba(30,41,59,0.09)] sm:p-6">
      <div className={`absolute inset-x-0 top-0 h-1 ${accent || "bg-pink-500"}`} />

      <div className="flex items-start justify-between gap-3">
        <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${color}`}>
          <Icon size={23} strokeWidth={2.2} />
        </div>

        <span className="rounded-full bg-gray-50 px-3 py-1 text-[10px] font-bold text-gray-400">
          آمار داشبورد
        </span>
      </div>

      <p className="mt-5 text-sm font-bold text-gray-500">{title}</p>

      <p className="mt-2 break-words text-2xl font-black tracking-tight text-gray-800 sm:text-3xl">
        {value}
      </p>

      <div className="mt-4 flex items-center justify-between gap-2">
        <p className="text-xs leading-6 text-gray-400">{description}</p>

        {href && (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gray-50 text-gray-400 transition group-hover:bg-pink-50 group-hover:text-pink-600">
            <ChevronLeft size={17} />
          </span>
        )}
      </div>
    </div>
  );

  if (href) {
    return <Link href={href} className="block h-full">{content}</Link>;
  }

  return content;
}

function QuickLink({ title, description, href, icon: Icon, number }) {
  return (
    <Link
      href={href}
      className="group relative flex items-center justify-between gap-3 overflow-hidden rounded-2xl border border-gray-100/80 bg-white p-4 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-pink-200 hover:shadow-md sm:p-5"
    >
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-pink-50 text-pink-600 transition duration-300 group-hover:bg-pink-600 group-hover:text-white">
          <Icon size={21} />
        </div>

        <div className="min-w-0">
          <p className="text-sm font-extrabold text-gray-800">{title}</p>
          <p className="mt-1 text-xs leading-5 text-gray-400">{description}</p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {number !== undefined && (
          <span className="rounded-lg bg-pink-50 px-2.5 py-1 text-xs font-black text-pink-600">
            {number}
          </span>
        )}

        <ArrowLeft
          size={17}
          className="text-gray-300 transition group-hover:-translate-x-1 group-hover:text-pink-600"
        />
      </div>
    </Link>
  );
}

export default async function AdminDashboard() {
  const cookieStore = await cookies();
  const token = cookieStore.get("khone-token")?.value;

  if (!token) redirect("/login");

  let payload;

  try {
    payload = await verifyToken(token);
  } catch {
    redirect("/login");
  }

  await connectDB();

  const userId = payload.userId || payload.id || payload._id;

  const user = await User.findById(userId)
    .select("_id role status storeName")
    .lean();

  if (!user || user.status !== "active") redirect("/login");
  if (user.role !== "admin") redirect("/");

  let stats = {
    productsCount: 0,
    customersCount: 0,
    uncheckedOrdersCount: 0,
    couponsCount: 0,
    announcementsCount: 0,
    lowStockCount: 0,
  };

  try {
    stats = await getAdminStats();
  } catch (error) {
    console.error("Admin dashboard stats error:", error);
  }

  const formatNumber = (number) =>
    Number(number || 0).toLocaleString("fa-IR");

  return (
    <main className="min-h-screen bg-[#f8f7fb] px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
      <div className="mx-auto max-w-7xl">

        <section className="relative mb-8 overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#24152f] via-[#422344] to-[#782e62] p-6 text-white shadow-xl shadow-pink-950/10 sm:p-9">
          <div className="pointer-events-none absolute -left-16 -top-20 h-64 w-64 rounded-full bg-pink-400/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-28 right-1/3 h-64 w-64 rounded-full bg-purple-400/10 blur-3xl" />

          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold text-pink-100">
                <Sparkles size={14} />
                پنل مدیریت خونه تولد
              </div>

              <h1 className="mt-5 text-2xl font-black sm:text-3xl">
                داشبورد مدیریت
              </h1>

              <p className="mt-3 text-sm text-white/65">
                خوش آمدید، {user.storeName || "مدیر عزیز"} 👋
              </p>

              <p className="mt-2 text-xs text-white/45">
                همه چیز برای مدیریت فروشگاه در یک نگاه
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:items-end">
              <Link
                href="/"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/20"
              >
                مشاهده فروشگاه
                <ArrowLeft size={17} />
              </Link>

              <Link
                href="/admin/orders"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-pink-500 px-5 py-3 text-sm font-black text-white shadow-lg shadow-pink-950/20 transition hover:bg-pink-400"
              >
                <Phone size={18} />
                ثبت سفارش تلفنی
              </Link>
            </div>
          </div>

          <div className="relative mt-8 flex flex-wrap items-center gap-3 border-t border-white/10 pt-5">
            <div className="flex items-center gap-2 text-xs text-white/60">
              <LayoutDashboard size={15} />
              <span>مرکز کنترل فروشگاه</span>
            </div>
            <span className="h-1 w-1 rounded-full bg-pink-300/60" />
            <span className="text-xs text-white/60">
              مدیریت محصولات، سفارش‌ها و مشتریان
            </span>
          </div>
        </section>

        <section>
          <div className="mb-5">
            <h2 className="text-lg font-black text-gray-800 sm:text-xl">
              نمای کلی فروشگاه
            </h2>
            <p className="mt-1 text-xs text-gray-400">
              خلاصه وضعیت بخش‌های مختلف
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              title="سفارشات بررسی‌نشده"
              value={formatNumber(stats.uncheckedOrdersCount)}
              icon={ClipboardCheck}
              color="bg-amber-50 text-amber-600"
              accent="bg-amber-400"
              description="سفارش‌های در انتظار بررسی یا پردازش"
              href="/admin/orders"
            />

            <StatCard
              title="محصولات فعال"
              value={formatNumber(stats.productsCount)}
              icon={Package}
              color="bg-pink-50 text-pink-600"
              accent="bg-pink-500"
              description="محصولات قابل نمایش در فروشگاه"
              href="/admin/products"
            />

            <StatCard
              title="مشتریان فعال"
              value={formatNumber(stats.customersCount)}
              icon={Users}
              color="bg-violet-50 text-violet-600"
              accent="bg-violet-500"
              description="حساب‌های مشتری فعال"
              href="/admin/customers"
            />

            <StatCard
              title="محصولات با موجودی کم"
              value={formatNumber(stats.lowStockCount)}
              icon={Boxes}
              color="bg-orange-50 text-orange-600"
              accent="bg-orange-400"
              description="محصولات دارای موجودی ۵ عدد یا کمتر"
              href="/admin/products"
            />

            <StatCard
              title="کدهای تخفیف فعال"
              value={formatNumber(stats.couponsCount)}
              icon={TicketPercent}
              color="bg-blue-50 text-blue-600"
              accent="bg-blue-500"
              description="کدهای تخفیف قابل استفاده"
              href="/admin/coupons"
            />

            <StatCard
              title="اطلاعیه‌های فعال"
              value={formatNumber(stats.announcementsCount)}
              icon={Megaphone}
              color="bg-emerald-50 text-emerald-600"
              accent="bg-emerald-500"
              description="اطلاعیه‌های فعال سایت"
              href="/admin/announcements"
            />
          </div>
        </section>

        <section className="mt-10">
          <div className="mb-5">
            <h2 className="text-lg font-black text-gray-800 sm:text-xl">
              دسترسی سریع
            </h2>
            <p className="mt-1 text-xs text-gray-400">
              ورود سریع به بخش‌های مدیریتی
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <QuickLink
              title="مدیریت محصولات"
              description="افزودن، ویرایش و بررسی محصولات"
              href="/admin/products"
              icon={Package}
            />

            <QuickLink
              title="مدیریت سفارش‌ها"
              description="مشاهده و پیگیری سفارش‌های مشتریان"
              href="/admin/orders"
              icon={ShoppingBag}
              number={formatNumber(stats.uncheckedOrdersCount)}
            />

            <QuickLink
              title="ثبت سفارش تلفنی"
              description="ثبت سفارش جدید برای مشتری تلفنی"
              href="/admin/orders"
              icon={Phone}
            />

            <QuickLink
              title="مدیریت مشتریان"
              description="مشاهده و مدیریت حساب مشتریان"
              href="/admin/customers"
              icon={Users}
            />

            <QuickLink
              title="مدیریت دسته‌بندی‌ها"
              description="افزودن دسته‌بندی و آپلود عکس"
              href="/admin/categories"
              icon={Tags}
            />

            <QuickLink
              title="درآمد و سود"
              description="گزارش فروش، سود و مطالبات"
              href="/admin/income"
              icon={TrendingUp}
            />

            <QuickLink
              title="هزینه‌های غیرمنتظره"
              description="ثبت خسارت و مدیریت هزینه‌های جانبی"
              href="/admin/expenses"
              icon={Wallet}
            />

            <QuickLink
              title="کدهای تخفیف"
              description="ساخت و مدیریت کدهای تخفیف"
              href="/admin/coupons"
              icon={TicketPercent}
            />

            <QuickLink
              title="اطلاعیه‌ها"
              description="مدیریت بنرها و اطلاعیه‌های سایت"
              href="/admin/announcements"
              icon={Megaphone}
            />

            <QuickLink
              title="یادداشت‌های مدیریت"
              description="ثبت، ویرایش و حذف یادداشت‌های عمومی"
              href="/admin/notes"
              icon={StickyNote}
            />
          </div>
        </section>

        <footer className="mt-10 rounded-2xl border border-gray-100 bg-white/70 px-5 py-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs font-medium text-gray-400">
              خونه تولد · پنل مدیریت فروشگاه
            </p>
            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-1 text-xs font-bold text-pink-600 transition hover:text-pink-700"
            >
              بررسی سفارش‌ها
              <ChevronLeft size={15} />
            </Link>
          </div>
        </footer>

      </div>
    </main>
  );
}