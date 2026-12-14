import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { connection } from "next/server";
import { auth, passwordSignInEnabled } from "./auth";
import { publicDemoEnabled } from "./public-demo";
import { db } from "./db";
import { supplierScope } from "./domain";

async function guestIdentity() {
  await connection();
  const viewer = await db.user.findUnique({
    where: { email: "viewer@modulepass.test" },
    include: {
      memberships: {
        where: { role: "VIEWER", project: { demo: true, code: { in: ["NG-SMR-FOAK", "NG-SMR-NOAK"] } } },
        include: { project: true },
        orderBy: { project: { code: "asc" } },
      },
    },
  });
  if (!viewer?.memberships.length) return null;
  return { ...viewer, name: "Demo guest", passwordHash: null, isGuest: true };
}

export async function identity() {
  if (publicDemoEnabled && !passwordSignInEnabled) return guestIdentity();
  const email = (await auth())?.user?.email;
  if (!email) return publicDemoEnabled ? guestIdentity() : null;
  const user = await db.user.findUnique({
    where: { email },
    include: { memberships: { include: { project: true }, orderBy: { project: { code: "asc" } } } },
  });
  return user && { ...user, isGuest: false };
}
export async function workspace(code?: string) {
  const user = await identity();
  if (!user) redirect("/login");
  const membership = code ? user.memberships.find(item => item.project.code === code) : user.memberships[0];
  if (!membership) notFound();
  return { user, membership, filter: { projectId: membership.projectId, ...supplierScope(membership.role, membership.supplierId) } };
}
export async function accessPassport(id: string) {
  const user = await identity();
  if (!user || !z.uuid().safeParse(id).success) return null;
  const passport = await db.passport.findFirst({
    where: { id, OR: user.memberships.map(membership => ({ projectId: membership.projectId, ...supplierScope(membership.role, membership.supplierId) })) },
  });
  if (!passport) return null;
  const membership = user.memberships.find(item => item.projectId === passport.projectId)!;
  return { user, passport, membership };
}
