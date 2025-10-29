import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { transactions, holdings } from "@/db/schema";
import { eq } from "drizzle-orm";
import { exportTransactionsToExcel, exportHoldingsToExcel } from "@/lib/exports/excel";
import { generateTransactionsPDF, generateHoldingsPDF } from "@/lib/exports/pdf";

export const dynamic = "force-dynamic";

// GET /api/export?type=transactions&format=xlsx&accountId=xxx
// GET /api/export?type=holdings&format=pdf&accountId=xxx
export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const searchParams = request.nextUrl.searchParams;
    const type = searchParams.get("type") as "transactions" | "holdings";
    const format = searchParams.get("format") as "xlsx" | "pdf";
    const accountId = searchParams.get("accountId");

    if (!type || !format || !accountId) {
      return NextResponse.json(
        { error: "type, format, and accountId are required" },
        { status: 400 }
      );
    }

    if (type === "transactions") {
      const data = await db.query.transactions.findMany({
        where: eq(transactions.accountId, accountId),
        orderBy: (transactions, { desc }) => [desc(transactions.date)],
      });

      let buffer: Buffer;
      let filename: string;
      let contentType: string;

      if (format === "xlsx") {
        buffer = await exportTransactionsToExcel(data, {
          filename: `transactions-${accountId}.xlsx`,
          includeMetadata: true,
        });
        filename = `transactions-${Date.now()}.xlsx`;
        contentType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
      } else {
        buffer = await generateTransactionsPDF(data, "Transactions Report");
        filename = `transactions-${Date.now()}.pdf`;
        contentType = "application/pdf";
      }

      return new NextResponse(new Uint8Array(buffer), {
        headers: {
          "Content-Type": contentType,
          "Content-Disposition": `attachment; filename="${filename}"`,
        },
      });
    } else if (type === "holdings") {
      const data = await db.query.holdings.findMany({
        where: eq(holdings.accountId, accountId),
      });

      let buffer: Buffer;
      let filename: string;
      let contentType: string;

      if (format === "xlsx") {
        buffer = await exportHoldingsToExcel(data, {
          filename: `holdings-${accountId}.xlsx`,
          includeMetadata: true,
        });
        filename = `holdings-${Date.now()}.xlsx`;
        contentType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
      } else {
        buffer = await generateHoldingsPDF(data, "Holdings Report");
        filename = `holdings-${Date.now()}.pdf`;
        contentType = "application/pdf";
      }

      return new NextResponse(new Uint8Array(buffer), {
        headers: {
          "Content-Type": contentType,
          "Content-Disposition": `attachment; filename="${filename}"`,
        },
      });
    }

    return NextResponse.json(
      { error: "Invalid export type" },
      { status: 400 }
    );
  } catch (error) {
    console.error("Error exporting data:", error);
    return NextResponse.json(
      { error: "Failed to export data" },
      { status: 500 }
    );
  }
}
