import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireHouseholdId, requireUserId, AuthzError } from "@/lib/authz";
import { householdExportFileSchema, type ImportSummary } from "@/lib/importExport";

export async function POST(request: Request) {
  try {
    const { householdId } = await requireHouseholdId();
    const userId = await requireUserId();

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "That file isn't valid JSON" }, { status: 400 });
    }

    const parsed = householdExportFileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: `That file doesn't look like a valid export (${parsed.error.issues[0]?.message ?? "invalid format"})` },
        { status: 400 }
      );
    }

    const members = await prisma.householdMember.findMany({
      where: { householdId },
      include: { user: { select: { id: true, name: true } } },
    });
    const memberIdByName = new Map(members.map((m) => [m.user.name.trim().toLowerCase(), m.user.id]));

    const summary: ImportSummary = {
      propertiesImported: 0,
      depositsImported: 0,
      paymentsImported: 0,
      paymentChangesImported: 0,
      rentPaymentsImported: 0,
      expensesImported: 0,
      skippedUnmatchedPayer: 0,
    };

    await prisma.$transaction(async (tx) => {
      for (const propertyData of parsed.data.properties) {
        const property = await tx.property.create({
          data: {
            householdId,
            name: propertyData.name,
            address: propertyData.address || null,
          },
        });
        summary.propertiesImported++;

        if (propertyData.mortgage) {
          const m = propertyData.mortgage;
          const mortgage = await tx.mortgage.create({
            data: {
              propertyId: property.id,
              originalPrincipal: m.originalPrincipal,
              annualInterestRate: m.annualInterestRate,
              termMonths: m.termMonths,
              startDate: m.startDate,
            },
          });

          for (const d of m.deposits) {
            const paidById = memberIdByName.get(d.paidByName.trim().toLowerCase());
            if (!paidById) {
              summary.skippedUnmatchedPayer++;
              continue;
            }
            await tx.depositContribution.create({
              data: { mortgageId: mortgage.id, paidById, date: d.date, amount: d.amount, note: d.note || null },
            });
            summary.depositsImported++;
          }

          for (const p of m.payments) {
            const paidById = memberIdByName.get(p.paidByName.trim().toLowerCase());
            if (!paidById) {
              summary.skippedUnmatchedPayer++;
              continue;
            }
            await tx.mortgagePayment.create({
              data: { mortgageId: mortgage.id, paidById, date: p.date, amount: p.amount, note: p.note || null },
            });
            summary.paymentsImported++;
          }

          for (const c of m.paymentChanges) {
            await tx.monthlyPaymentChange.create({
              data: {
                mortgageId: mortgage.id,
                effectiveDate: c.effectiveDate,
                previousMonthlyPayment: c.previousMonthlyPayment,
                newMonthlyPayment: c.newMonthlyPayment,
                note: c.note || null,
              },
            });
            summary.paymentChangesImported++;
          }
        }

        for (const r of propertyData.rentPayments) {
          await tx.rentPayment.create({
            data: {
              propertyId: property.id,
              date: r.date,
              amount: r.amount,
              note: r.note || null,
              payerName: r.payerName || null,
              loggedById: userId,
            },
          });
          summary.rentPaymentsImported++;
        }

        for (const e of propertyData.expenses) {
          const paidById = memberIdByName.get(e.paidByName.trim().toLowerCase());
          if (!paidById) {
            summary.skippedUnmatchedPayer++;
            continue;
          }
          await tx.expense.create({
            data: {
              propertyId: property.id,
              paidById,
              date: e.date,
              amount: e.amount,
              category: e.category,
              note: e.note || null,
            },
          });
          summary.expensesImported++;
        }
      }
    });

    return NextResponse.json(summary);
  } catch (err) {
    if (err instanceof AuthzError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }
}
