import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { auth, guestEmail, guestIdentity } from "./auth";
import { db } from "./db";
import { supplierScope } from "./domain";

export async function identity() {
  const email = (await auth())?.user?.email;
  if (!email) return null;
  if (email === guestEmail) return guestIdentity();
  return db.user.findUnique({ where: { email }, include: { memberships: { include: { project: true }, orderBy: { project: { code: "asc" } } } } });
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
