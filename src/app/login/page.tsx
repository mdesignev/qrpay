import type { Metadata } from "next";
import { DemoBanner, Logo } from "@/components/brand";
import { AUTH_CHANNEL, IS_DEMO } from "@/lib/env";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "تسجيل الدخول" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : "/dashboard";
  return (
    <>
      <DemoBanner />
      <main id="main" className="flex flex-1 items-center justify-center bg-blue px-4 py-12">
        <div className="w-full max-w-sm rounded-[30px] bg-white p-7">
          <Logo />
          <h1 className="mt-6 font-display text-4xl leading-tight">ادخل أو سجّل حساب جديد</h1>
          <p className="mt-1.5 text-ink-2">
            {AUTH_CHANNEL === "phone" ? "هنبعتلك كود على موبايلك." : "هنبعتلك كود على إيميلك."} مفيش باسورد.
          </p>
          <LoginForm channel={AUTH_CHANNEL} next={next} demo={IS_DEMO} />
        </div>
      </main>
    </>
  );
}
