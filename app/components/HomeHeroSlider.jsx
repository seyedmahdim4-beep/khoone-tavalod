"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

const mobileSlides = [
  {
    image: "/hero-banner.png",
    alt: "محصولات و لوازم تولد خونه تولد",
  },
  {
    image: "/hero-banner1.png",
    alt: "تخفیف‌ها و محصولات ویژه خونه تولد",
  },
];

const desktopSlides = [
  {
    image: "/hero-desktop1.webp",
    alt: "محصولات خونه تولد",
  },
  {
    image: "/hero-desktop2.webp",
    alt: "مشاهده محصولات خونه تولد",
  },
];

export default function HomeHeroSlider() {
  const [mobileActive, setMobileActive] = useState(0);
  const [desktopActive, setDesktopActive] = useState(0);
  const [paused, setPaused] = useState(false);

  const nextMobile = () => {
    setMobileActive((current) => (current + 1) % mobileSlides.length);
  };

  const previousMobile = () => {
    setMobileActive(
      (current) => (current - 1 + mobileSlides.length) % mobileSlides.length
    );
  };

  const nextDesktop = () => {
    setDesktopActive((current) => (current + 1) % desktopSlides.length);
  };

  const previousDesktop = () => {
    setDesktopActive(
      (current) => (current - 1 + desktopSlides.length) % desktopSlides.length
    );
  };

  useEffect(() => {
    if (paused) return;

    const timer = setInterval(() => {
      setMobileActive((current) => (current + 1) % mobileSlides.length);
      setDesktopActive((current) => (current + 1) % desktopSlides.length);
    }, 5000);

    return () => clearInterval(timer);
  }, [paused]);

  return (
    <>
      {/* اسلایدر موبایل */}
      <section
        className="home-slider relative w-full overflow-hidden bg-pink-50 lg:hidden"
        aria-label="اسلایدر محصولات خونه تولد"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={() => setPaused(true)}
        onTouchEnd={() => setPaused(false)}
      >
        {mobileSlides.map((slide, index) => (
          <div
            key={slide.image}
            className={`absolute inset-0 transition-opacity duration-700 ${
              mobileActive === index
                ? "z-10 opacity-100"
                : "z-0 opacity-0"
            }`}
            aria-hidden={mobileActive !== index}
          >
            <Link
              href="/products"
              tabIndex={mobileActive === index ? 0 : -1}
              className="block h-full w-full"
            >
              <img
                src={slide.image}
                alt={slide.alt}
                className="h-full w-full object-cover object-center"
                draggable="false"
              />
            </Link>
          </div>
        ))}

        <button
          type="button"
          onClick={previousMobile}
          aria-label="اسلاید قبلی"
          className="absolute right-4 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-800 shadow-md sm:right-6 sm:h-12 sm:w-12"
        >
          <ChevronRight size={24} />
        </button>

        <button
          type="button"
          onClick={nextMobile}
          aria-label="اسلاید بعدی"
          className="absolute left-4 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-800 shadow-md sm:left-6 sm:h-12 sm:w-12"
        >
          <ChevronLeft size={24} />
        </button>

        <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 sm:bottom-5">
          {mobileSlides.map((slide, index) => (
            <button
              key={slide.image}
              type="button"
              onClick={() => setMobileActive(index)}
              aria-label={`رفتن به اسلاید ${index + 1}`}
              aria-current={mobileActive === index}
              className={`h-2.5 rounded-full transition-all duration-300 ${
                mobileActive === index
                  ? "w-7 bg-pink-600"
                  : "w-2.5 bg-white/90"
              }`}
            />
          ))}
        </div>
      </section>

      {/* اسلایدر دسکتاپ */}
      <section
        className="relative hidden aspect-[16/5] w-full overflow-hidden bg-pink-50 lg:block"
        aria-label="اسلایدر دسکتاپ خونه تولد"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {desktopSlides.map((slide, index) => (
          <div
            key={slide.image}
            className={`absolute inset-0 transition-opacity duration-700 ${
              desktopActive === index
                ? "z-10 opacity-100"
                : "z-0 opacity-0"
            }`}
            aria-hidden={desktopActive !== index}
          >
            <Link
              href="/products"
              tabIndex={desktopActive === index ? 0 : -1}
              className="block h-full w-full"
            >
              <img
                src={slide.image}
                alt={slide.alt}
                className="h-full w-full object-cover object-center"
                draggable="false"
              />
            </Link>
          </div>
        ))}

        <button
          type="button"
          onClick={previousDesktop}
          aria-label="اسلاید قبلی"
          className="absolute right-4 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-800 shadow-md sm:right-6 sm:h-12 sm:w-12"
        >
          <ChevronRight size={24} />
        </button>

        <button
          type="button"
          onClick={nextDesktop}
          aria-label="اسلاید بعدی"
          className="absolute left-4 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-800 shadow-md sm:left-6 sm:h-12 sm:w-12"
        >
          <ChevronLeft size={24} />
        </button>

        <div className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2">
          {desktopSlides.map((slide, index) => (
            <button
              key={slide.image}
              type="button"
              onClick={() => setDesktopActive(index)}
              aria-label={`رفتن به اسلاید ${index + 1}`}
              aria-current={desktopActive === index}
              className={`h-2.5 rounded-full transition-all duration-300 ${
                desktopActive === index
                  ? "w-7 bg-pink-600"
                  : "w-2.5 bg-white/90"
              }`}
            />
          ))}
        </div>
      </section>
    </>
  );
}