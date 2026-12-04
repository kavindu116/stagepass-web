import Link from "next/link";
import { logoutAction } from "@/lib/auth-actions";
import { getSessionUser } from "@/lib/session";

/**
 * Server component for the header: "Sign in" when signed out, name + My tickets + Sign out when signed in.
 * Drop <AccountMenu /> into your Header where the avatar / sign-in button goes.
 */
export async function AccountMenu() {
  const user = await getSessionUser();
  if (!user) {
    return (
      <Link href="/login" className="rounded-[10px] bg-accent px-4 py-2.5 text-sm font-bold text-accent-ink hover:bg-accent-hover">
        Sign in
      </Link>
    );
  }
  return (
    <div className="flex items-center gap-3 text-sm">
      <Link href="/tickets" className="hover:text-ink">My tickets</Link>
      <span className="hidden text-soft sm:inline" title={user.email}>{user.fullName.split(" ")[0]}</span>
      <form action={logoutAction}>
        <button type="submit" className="rounded-[10px] border border-line-soft px-3 py-2 hover:border-soft">
          Sign out
        </button>
      </form>
    </div>
  );
}
