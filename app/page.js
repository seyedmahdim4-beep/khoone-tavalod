import HomeHeroSlider from "@/app/components/HomeHeroSlider";
import BestSellingSlider from "@/app/components/BestSellingSlider";
import Announcement from "@/models/Announcement";
import Link from "next/link";
import {
  ArrowLeft,
  Truck,
  ShieldCheck,
  Headphones,
  Package,
  Cake,
  Palette,
  Cookie,
} from "lucide-react";
import connectDB from "@/lib/db";
import Product from "@/models/Product";

// دسته‌بندی‌های صفحه اصلی
const categories = [
  {
    name: "تم تولد",
    icon: Cake,
    color: "bg-[#F9EEF2]",
  },
  {
    name: " آتیش بازی",
    icon: Cookie,
    color: "bg-[#FBF2EC]",
  },
  {
    name: " شمع ها ",
    icon: Palette,
    color: "bg-[#F4EFF7]",
  },
  {
    name: "شاخه گل",
    icon: Package,
    color: "bg-[#EEF3F8]",
  },
  {
    name: " گل و عروسک",
    icon: Cake,
    color: "bg-[#F9EEF2]",
  },
  {
    name: "بوبو بالن ",
    icon: Cookie,
    color: "bg-[#FBF2EC]",
  },
  {
    name: " تاپر مناسبتی ",
    icon: Palette,
    color: "bg-[#F4EFF7]",
  },
  {
    name: "ظروف یکبارمصرف",
    icon: Package,
    color: "bg-[#EEF3F8]",
  },
  {
    name: " بادکنک",
    icon: Cake,
    color: "bg-[#F9EEF2]",
  },
  {
    name: "برف شادی ",
    icon: Cookie,
    color: "bg-[#FBF2EC]",
  },
  {
    name: "تزئینات کیک",
    icon: Palette,
    color: "bg-[#F4EFF7]",
  },
  {
    name: "کادویی ",
    icon: Package,
    color: "bg-[#EEF3F8]",
  },
];

function SectionTitle({ title, subtitle }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-3">
      <div>
        <h2 className="text-xl font-black text-[#49343D] sm:text-2xl">
          {title}
        </h2>

        <p className="mt-2 text-xs text-[#A38E97] sm:text-sm">
          {subtitle}
        </p>
      </div>

      <Link
        href="/products"
        className="flex shrink-0 items-center gap-1 text-xs font-bold text-[#B96882] transition hover:text-[#A95773]"
      >
        مشاهده همه
        <ArrowLeft size={15} />
      </Link>
    </div>
  );
}

export default async function Home() {
  let products = [];
  let announcements = [];

  try {
    await connectDB();

    const [productResult, announcementResult] = await Promise.all([
      Product.find({
        isActive: true,
        popular: true,
      })
        .sort({ createdAt: -1 })
        .limit(8)
        .select("name price stock image emoji discountPercent")
        .lean(),

      Announcement.find({
        isActive: true,
      })
        .sort({ sortOrder: 1, createdAt: -1 })
        .limit(6)
        .select("title text image")
        .lean(),
    ]);

    products = productResult.map((product) => ({
      ...product,
      _id: product._id.toString(),
    }));

    announcements = announcementResult.map((item) => ({
      ...item,
      _id: item._id.toString(),
    }));
  } catch (error) {
    console.error("Homepage data error:", error);
  }

  return (
    <main
      dir="rtl"
      className="min-h-screen w-full bg-[#FFFAFC] pb-14 text-[#35242B]"
    >
      {/* اسلایدر اصلی */}
      <HomeHeroSlider />

      <div className="mx-auto w-full max-w-[1240px] px-4 sm:px-6 lg:px-8">

        {/* خدمات فروشگاه */}
        <section className="my-8 lg:my-20">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              {
                icon: Package,
                title: "تنوع محصولات",
                desc: "انواع لوازم قنادی",
              },
              {
                icon: Truck,
                title: "ارسال سفارش",
                desc: "به سراسر کشور",
              },
              {
                icon: ShieldCheck,
                title: "خرید مطمئن",
                desc: "پرداخت امن",
              },
              {
                icon: Headphones,
                title: "پشتیبانی",
                desc: "همراه شما هستیم",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="flex items-center gap-3 rounded-2xl border border-[#F0E1E7] bg-white p-3 transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(169,87,115,0.06)] sm:p-4"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F9EEF2] text-[#C97891]">
                  <item.icon size={21} strokeWidth={1.8} />
                </div>

                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#49343D] sm:text-sm">
                    {item.title}
                  </p>

                  <p className="mt-1 text-[10px] text-[#A38E97] sm:text-xs">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* دسته‌بندی محصولات */}
        <section className="my-12 lg:my-30">
          <SectionTitle
            title="دسته‌بندی محصولات"
            subtitle="محصول موردنظرت رو راحت‌تر پیدا کن"
          />

          <div
            className="
              flex gap-5 overflow-x-auto pb-4
              sm:gap-7
              lg:grid lg:grid-cols-6 lg:gap-x-2 lg:gap-y-9
              lg:overflow-visible lg:pb-0
            "
            style={{
              scrollbarWidth: "thin",
              scrollbarColor: "#E8C8D3 transparent",
            }}
          >
            {categories.map((category, index) => {
              const Icon = category.icon;

              return (
                <Link
                  href={`/products?category=${encodeURIComponent(category.name)}`}
                  key={`${category.name}-${index}`}
                  className="
                    group flex min-w-[100px] shrink-0 flex-col
                    items-center gap-3
                    lg:min-w-0 lg:shrink
                  "
                >
                  <div
                    className="
                      flex h-24 w-24 items-center justify-center
                      rounded-full border border-[#F0E1E7]
                      bg-white p-1 transition duration-300
                      group-hover:border-[#D9A5B6]
                      group-hover:shadow-[0_6px_20px_rgba(169,87,115,0.10)]
                      sm:h-28 sm:w-28
                      lg:h-32 lg:w-32
                    "
                  >
                    <div
                      className={`flex h-full w-full items-center justify-center rounded-full ${category.color}`}
                    >
                      <Icon
                        size={38}
                        strokeWidth={1.6}
                        className="text-[#A96880] transition duration-300 group-hover:scale-110"
                      />
                    </div>
                  </div>

                  <span
                    className="
                      max-w-[110px] text-center text-xs font-bold
                      text-[#604B54] transition
                      group-hover:text-[#B96882] sm:text-sm
                    "
                  >
                    {category.name}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* محصولات پرفروش */}
        <section className="my-12 lg:my-40">
          <BestSellingSlider products={products} />
        </section>

        {/* اطلاعیه‌های فروشگاه */}
        <section className="my-12 lg:my-20">
          <SectionTitle
            title="اطلاعیه‌های خونه تولد"
            subtitle="آخرین خبرها و اطلاعیه‌های فروشگاه"
          />

          {announcements.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {announcements.map((announcement) => (
                <article
                  key={announcement._id}
                  className="overflow-hidden rounded-2xl border border-[#F0E1E7] bg-white transition duration-200 hover:-translate-y-1 hover:shadow-[0_10px_28px_rgba(169,87,115,0.08)]"
                >
                  {announcement.image && (
                    <div className="h-48 overflow-hidden bg-[#F9EEF2]">
                      <img
                        src={announcement.image}
                        alt={announcement.title}
                        className="h-full w-full object-cover transition duration-500 hover:scale-[1.03]"
                      />
                    </div>
                  )}

                  <div className="p-5 text-right">
                    <h3 className="text-base font-black leading-7 text-[#49343D]">
                      {announcement.title}
                    </h3>

                    <p className="mt-3 whitespace-pre-line text-sm leading-7 text-[#8F7C84]">
                      {announcement.text}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-[#F0E1E7] bg-white px-5 py-10 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F9EEF2] text-[#C97891]">
                <Package size={25} />
              </div>

              <p className="mt-4 text-sm font-bold text-[#806B74]">
                در حال حاضر اطلاعیه‌ای ثبت نشده است.
              </p>
            </div>
          )}
        </section>

      </div>
    </main>
  );
}