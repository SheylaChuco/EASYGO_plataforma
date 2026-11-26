import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Shell from "@/components/admin/Shell";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { data } = await createClient().auth.getUser();
  if (!data.user) redirect("/admin/login");
  return <Shell email={data.user.email ?? ""}>{children}</Shell>;
}
