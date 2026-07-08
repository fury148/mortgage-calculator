import { redirect } from "next/navigation";

export default function JoinPage({
  searchParams,
}: {
  searchParams: { code?: string };
}) {
  const { code } = searchParams;
  redirect(code ? `/register?code=${encodeURIComponent(code)}` : "/register");
}
