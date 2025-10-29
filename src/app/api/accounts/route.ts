import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { accounts, insertAccountSchema } from "@/db/schema";
import { eq } from "drizzle-orm";
import type { ApiResponse } from "@/types";

export const dynamic = "force-dynamic";

// GET /api/accounts
export async function GET(request: NextRequest): Promise<NextResponse<ApiResponse<typeof accounts.$inferSelect[]>>> {
  try {
    const searchParams = request.nextUrl.searchParams;
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json(
        { error: "userId is required" },
        { status: 400 }
      );
    }

    const userAccounts = await db.query.accounts.findMany({
      where: eq(accounts.userId, userId),
      orderBy: (accounts, { desc }) => [desc(accounts.createdAt)],
    });

    return NextResponse.json({ data: userAccounts });
  } catch (error) {
    console.error("Error fetching accounts:", error);
    return NextResponse.json(
      { error: "Failed to fetch accounts" },
      { status: 500 }
    );
  }
}

// POST /api/accounts
export async function POST(request: NextRequest): Promise<NextResponse<ApiResponse<typeof accounts.$inferInsert>>> {
  try {
    const body = await request.json();

    const validatedData = insertAccountSchema.parse(body);

    const [newAccount] = await db
      .insert(accounts)
      .values(validatedData)
      .returning();

    return NextResponse.json(
      { data: newAccount, message: "Account created successfully" },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating account:", error);

    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Failed to create account" },
      { status: 500 }
    );
  }
}
