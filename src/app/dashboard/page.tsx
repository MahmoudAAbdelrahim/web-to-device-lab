import Dashboard from "@/components/Dashboard";
import LoginForm from "@/components/LoginForm";
import { isAuthed } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ s?: string }>;
}) {
  const { s } = await searchParams;
  if (!(await isAuthed())) return <LoginForm />;
  return <Dashboard initialSessionId={s} />;
}
