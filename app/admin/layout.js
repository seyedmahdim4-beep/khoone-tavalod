
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import connectDB from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import User from "@/models/User";
import AdminSidebar from "./components/AdminSidebar";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }) {
  const cookieStore = await cookies();
  const token = cookieStore.get("khone-token")?.value;

  if (!token) {
    redirect("/login");
  }

  let payload;

  try {
    payload = await verifyToken(token);
  } catch {
    redirect("/login");
  }

  await connectDB();

  const user = await User.findById(payload.userId)
    .select("_id role status")
    .lean();

  if (!user || user.status !== "active") {
    redirect("/login");
  }

  if (user.role !== "admin") {
    redirect("/");
  }

  return (
    <div className="min-h-screen bg-gray-50 md:flex">
      <AdminSidebar />

      <div className="min-w-0 flex-1">
        {children}
      </div>
    </div>
  );
}
