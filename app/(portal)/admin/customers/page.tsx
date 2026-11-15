import type { Metadata } from "next";
import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { AdminHeader, AdminPage } from "@/components/admin/AdminPage";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { db } from "@/lib/db";
import type { Prisma } from "@/lib/generated/prisma/client";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.customers");
  return { title: t("title") };
}

/** ADMIN only: customer accounts (brief §8: view, deactivate). */
export default function CustomersPage({ searchParams }: PageProps<"/admin/customers">) {
  return (
    <AdminPage area="customers">
      {async () => {
        const sp = await searchParams;
        const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
        const where: Prisma.UserWhereInput = {
          role: "CUSTOMER",
          ...(q
            ? {
                OR: [
                  { email: { contains: q, mode: "insensitive" } },
                  { name: { contains: q, mode: "insensitive" } },
                  { company: { contains: q, mode: "insensitive" } },
                ],
              }
            : {}),
        };
        const [t, tCommon, format, customers] = await Promise.all([
          getTranslations("Admin.customers"),
          getTranslations("Admin.common"),
          getFormatter(),
          db.user.findMany({
            where,
            orderBy: { createdAt: "desc" },
            take: 200,
            select: { id: true, name: true, company: true, email: true, emailVerified: true, active: true, createdAt: true, _count: { select: { orders: true } } },
          }),
        ]);
        return (
          <>
            <AdminHeader title={t("title")}>
              <form method="get" action="/admin/customers" role="search" className="flex gap-2">
                <Input name="q" type="search" defaultValue={q} placeholder={t("searchPlaceholder")} aria-label={tCommon("search")} className="h-9 w-64 bg-white" />
                <button type="submit" className={buttonVariants({ variant: "default", size: "sm" })}>
                  {tCommon("search")}
                </button>
              </form>
            </AdminHeader>
            {customers.length === 0 ? (
              <p className="rounded-xl bg-white p-6 text-muted-foreground ring-1 ring-foreground/10">{t("empty")}</p>
            ) : (
              <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-foreground/10">
                <table className="w-full text-sm">
                  <thead className="bg-paper text-muted-foreground">
                    <tr>
                      <th scope="col" className="px-4 py-3 text-start font-medium">{t("name")}</th>
                      <th scope="col" className="px-4 py-3 text-start font-medium">{t("email")}</th>
                      <th scope="col" className="px-4 py-3 text-start font-medium">{t("verified")}</th>
                      <th scope="col" className="px-4 py-3 text-end font-medium">{t("orders")}</th>
                      <th scope="col" className="px-4 py-3 text-start font-medium">{t("joined")}</th>
                      <th scope="col" className="px-4 py-3 text-start font-medium">{t("status")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {customers.map((c) => (
                      <tr key={c.id} className="hover:bg-paper/60">
                        <td className="px-4 py-3">
                          <Link href={`/admin/customers/${c.id}`} className="font-semibold text-brand-blue hover:underline">
                            {c.name ?? c.email}
                          </Link>
                          {c.company && <div className="text-xs text-muted-foreground">{c.company}</div>}
                        </td>
                        <td className="px-4 py-3" dir="ltr">{c.email}</td>
                        <td className="px-4 py-3">{c.emailVerified ? tCommon("yes") : tCommon("no")}</td>
                        <td className="px-4 py-3 text-end">{format.number(c._count.orders)}</td>
                        <td className="px-4 py-3">{format.dateTime(c.createdAt, { dateStyle: "medium" })}</td>
                        <td className="px-4 py-3">
                          <Badge variant={c.active ? "success" : "destructive"}>{c.active ? t("active") : t("inactive")}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        );
      }}
    </AdminPage>
  );
}
