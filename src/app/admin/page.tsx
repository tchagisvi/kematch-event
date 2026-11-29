import { AdminDashboard } from "@/components/admin-dashboard";

export const metadata = { title: "Administration — KEMATCH EVENT", robots: { index: false, follow: false } };

export default function Admin() {
  return <AdminDashboard />;
}
