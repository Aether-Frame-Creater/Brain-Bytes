// /lib/fetchUsers.ts
"use server";

import { prisma } from "@/lib/prisma";
import { currentUser } from "@clerk/nextjs/server";

export const fetchUsers = async () => {
  try {
    const clerkUser = await currentUser();

    if (!clerkUser || !clerkUser.id) {
      throw new Error("No authenticated user found");
    }

    let mongoUser = await prisma.user.findUnique({
      where: {
        clerkUserId: clerkUser.id,
      },
    });

    if (!mongoUser) {
      const username =
        clerkUser.username ??
        `${clerkUser.firstName ?? ""} ${clerkUser.lastName ?? ""}`.trim();
      const newUser = {
        clerkUserId: clerkUser.id,
        username,
        email: clerkUser.emailAddresses?.[0]?.emailAddress ?? "",
        profilePic: clerkUser.imageUrl ?? null,
      };

      mongoUser = await prisma.user.create({
        data: newUser,
      });
    }

    const quizResults = await prisma.quizResult.findMany({
      where: {
        userId: mongoUser.id,
      },
    });

    return {
      data: {
        user: mongoUser,
        quizResults,
      },
    };
  } catch (error) {
    console.error("fetchUsers error:", error);
    throw new Error("Failed to fetch or create user");
  }
};
