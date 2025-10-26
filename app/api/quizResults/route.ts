// /app/api/quizResults/route.ts
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const quizResults = await prisma.quizResult.findMany();
    return new Response(JSON.stringify(quizResults), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(
      JSON.stringify({ error: "Failed to fetch quiz results" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}
