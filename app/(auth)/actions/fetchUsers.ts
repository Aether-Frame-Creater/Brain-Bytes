"use server";
import { prisma } from "@/lib/prisma";
import { currentUser } from "@clerk/nextjs/server";

export const fetchUsers = async () => {
  try {
    const clerkUser = await currentUser();

    if (!clerkUser) {
      console.error("[fetchUsers] No Clerk user found");
      return null;
    }

    console.log("[fetchUsers] Clerk user id:", clerkUser.id);

    let mongoUser = await prisma.user.findUnique({
      where: { clerkUserId: clerkUser.id },
    });

    if (!mongoUser) {
      console.log("[fetchUsers] Mongo user not found, creating new user");
      const username =
        clerkUser.username ??
        `${clerkUser.firstName ?? ""} ${clerkUser.lastName ?? ""}`.trim();
      const newUserData = {
        clerkUserId: clerkUser.id,
        username,
        email: clerkUser.emailAddresses?.[0]?.emailAddress || "",
        profilePic: clerkUser.imageUrl || null,
      };
      mongoUser = await prisma.user.create({ data: newUserData });
      console.log("[fetchUsers] Created Mongo user:", mongoUser);
    } else {
      console.log("[fetchUsers] Found Mongo user:", mongoUser);
    }

    const quizResults = await prisma.quizResult.findMany({
      where: { userId: mongoUser.id },
    });

    return {
      data: {
        user: mongoUser,
        quizResults,
      },
    };
  } catch (error) {
    console.error("[fetchUsers] Error:", error);
    return null;
  }
};
