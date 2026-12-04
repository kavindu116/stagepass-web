import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { Header } from "@/components/Header";
import { getSessionUser, safeNext } from "@/lib/session";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await getSessionUser()) redirect(next);          // already signed in

  return (
    <>
      <Header showSearch={false} />
      <main className="mx-auto flex max-w-md flex-col gap-6 px-6 pb-20 pt-14">
        <div className="flex flex-col gap-2 text-center">
          <h1 className="font-display text-4xl font-bold tracking-tight">Sign in</h1>
          <p className="text-soft">Welcome back. Sign in to book seats and see your tickets.</p>
        </div>
        <div className="rounded-[20px] border border-line bg-surface p-7">
          <AuthForm mode="login" next={next} />
        </div>
      </main>
    </>
  );
}
