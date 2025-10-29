import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { transactions, insertTransactionSchema } from "@/db/schema";
import { eq, desc, and, gte, lte } from "drizzle-orm";
import type { ApiResponse } from "@/types";

export const dynamic = "force-dynamic";

// GET /api/transactions
export async function GET(request: NextRequest): Promise<NextResponse<ApiResponse<typeof transactions.$inferSelect[]>>> {
  try {
    const searchParams = request.nextUrl.searchParams;
    const accountId = searchParams.get("accountId");
    const fromDate = searchParams.get("from");
    const toDate = searchParams.get("to");

    if (!accountId) {
      return NextResponse.json(
        { error: "accountId is required" },
        { status: 400 }
      );
    }

    const conditions = [eq(transactions.accountId, accountId)];

    if (fromDate) {
      conditions.push(gte(transactions.date, new Date(fromDate)));
    }

    if (toDate) {
      conditions.push(lte(transactions.date, new Date(toDate)));
    }

    const accountTransactions = await db.query.transactions.findMany({
      where: and(...conditions),
      orderBy: [desc(transactions.date)],
      limit: 1000,
    });

    return NextResponse.json({ data: accountTransactions });
  } catch (error) {
    console.error("Error fetching transactions:", error);
    return NextResponse.json(
      { error: "Failed to fetch transactions" },
      { status: 500 }
    );
  }
}

// POST /api/transactions
export async function POST(request: NextRequest): Promise<NextResponse<ApiResponse<typeof transactions.$inferInsert>>> {
  try {
    const body = await request.json();

    const validatedData = insertTransactionSchema.parse(body);

    const [newTransaction] = await db
      .insert(transactions)
      .values(validatedData)
      .returning();

    return NextResponse.json(
      { data: newTransaction, message: "Transaction created successfully" },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating transaction:", error);

    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Failed to create transaction" },
      { status: 500 }
    );
  }
}
