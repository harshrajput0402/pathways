import { redirect } from "next/navigation";
import { ConsoleSidebar } from "@/components/ConsoleSidebar";
import { getStaffSession } from "@/lib/auth";

export default async function ConsoleLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const staff = await getStaffSession();
  if (!staff) redirect("/login");
  if (staff.mustChangePassword) redirect("/change-password");

  return (
    <div className="console-layout">
      <ConsoleSidebar fullName={staff.fullName} email={staff.email} role={staff.role} />
      <main className="console-main"><div className="console-content">{children}</div></main>
    </div>
  );
}
