import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { ProfileView } from "@/components/ProfileView";
import { fetchProfile } from "@/lib/api";

export const metadata: Metadata = { title: "Your profile" };
export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const profile = await fetchProfile();       // middleware already sent signed-out users to /login
  if (!profile) notFound();

  return (
    <>
      <Header showSearch={false} />
      <ProfileView profile={profile} />
    </>
  );
}
