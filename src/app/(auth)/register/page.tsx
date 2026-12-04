import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { Header } from "@/components/Header";
import { getSessionUser, safeNext } from "@/lib/session";

export const metadata: Metadata = { title: "Create your account" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await getSessionUser()) redirect(next);          // already signed in

  return (
    <>
      <Header showSearch={false} />
      <main className="mx-auto flex max-w-md flex-col gap-6 px-6 pb-20 pt-14">
        <div className="flex flex-col gap-2 text-center">
          <h1 className="font-display text-4xl font-bold tracking-tight">Create your account</h1>
          <p className="text-soft">Book seats, get e-tickets by email and keep them all in one place.</p>
        </div>
        <div className="rounded-[20px] border border-line bg-surface p-7">
          <AuthForm mode="register" next={next} />
        </div>
      </main>
    </>
  );
}
