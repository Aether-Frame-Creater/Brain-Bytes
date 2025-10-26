import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// --- GET handler for quiz eligibility check ---
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId");

  if (!userId) {
    return NextResponse.json(
      { canAttempt: false, error: "No userId provided" },
      { status: 400 }
    );
  }

  try {
    // Check if there's already a quizResult for this user
    const existingUser = await prisma.user.findUnique({
      where: { id: userId },
      include: { quizResults: true },
    });

    if (!existingUser) {
      return NextResponse.json(
        { canAttempt: false, error: "User not found" },
        { status: 404 }
      );
    }

    // Only allow one quiz attempt!
    const canAttempt = !existingUser.quizResults.length;

    return NextResponse.json({ canAttempt });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { canAttempt: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

// --- POST handler for submitting quiz result ---
export async function POST(req: NextRequest) {
  const body = await req.json();
  const { userId, quizScore, correctAnswers, wrongAnswers } = body;

  if (!userId) {
    return NextResponse.json({ error: "No userId provided" }, { status: 400 });
  }

  try {
    let existingUser = await prisma.user.findUnique({
      where: { id: userId },
      include: { quizResults: true },
    });

    if (
      existingUser &&
      existingUser.quizResults &&
      existingUser.quizResults.length > 0
    ) {
      const updatedUserStats = await prisma.quizResult.update({
        where: { id: existingUser.quizResults[0].id },
        data: {
          quizScore: existingUser.quizResults[0].quizScore + quizScore,
          correctAnswers:
            existingUser.quizResults[0].correctAnswers + correctAnswers,
          wrongAnswers: existingUser.quizResults[0].wrongAnswers + wrongAnswers,
        },
      });
      return NextResponse.json({ updatedUserStats });
    } else {
      const newUser = await prisma.user.update({
        where: { id: userId },
        data: {
          quizResults: {
            create: {
              quizScore: quizScore,
              correctAnswers: correctAnswers,
              wrongAnswers: wrongAnswers,
            },
          },
        },
      });
      return NextResponse.json({ newUser });
    }
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
