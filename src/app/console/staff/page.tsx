import { redirect } from "next/navigation";
import { StaffManager } from "@/components/StaffManager";
import { getStaffSession } from "@/lib/auth";

export default async function StaffPage() {
  const staff = await getStaffSession();
  if (!staff) redirect("/login");
  if (staff.mustChangePassword) redirect("/change-password");
  if (staff.role !== "admin") redirect("/console");
  return <StaffManager />;
}
