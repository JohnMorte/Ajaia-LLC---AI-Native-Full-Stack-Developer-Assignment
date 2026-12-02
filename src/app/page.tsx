import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { LoginPicker } from "@/components/LoginPicker";
import { DashboardClient } from "@/components/DashboardClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [currentUser, allUsers] = await Promise.all([
    getCurrentUser(),
    prisma.user.findMany({
      select: { id: true, name: true, email: true },
      orderBy: { name: "asc" },
    }),
  ]);

  if (!currentUser) {
    return <LoginPicker users={allUsers} />;
  }

  const [owned, shared] = await Promise.all([
    prisma.document.findMany({
      where: { ownerId: currentUser.id },
      select: {
        id: true,
        title: true,
        updatedAt: true,
        owner: { select: { id: true, name: true, email: true } },
        _count: { select: { shares: true } },
      },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.document.findMany({
      where: { shares: { some: { userId: currentUser.id } } },
      select: {
        id: true,
        title: true,
        updatedAt: true,
        owner: { select: { id: true, name: true, email: true } },
        _count: { select: { shares: true } },
        shares: { where: { userId: currentUser.id }, select: { role: true } },
      },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  return (
    <DashboardClient
      currentUser={currentUser}
      allUsers={allUsers}
      owned={owned.map((d) => ({ ...d, updatedAt: d.updatedAt.toISOString() }))}
      shared={shared.map((d) => ({
        id: d.id,
        title: d.title,
        updatedAt: d.updatedAt.toISOString(),
        owner: d.owner,
        _count: d._count,
        shareRole: d.shares[0]?.role ?? "EDITOR",
      }))}
    />
  );
}
