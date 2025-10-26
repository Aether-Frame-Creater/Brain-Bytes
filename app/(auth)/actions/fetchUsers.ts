"use server";
import { prisma } from "@/lib/prisma";
import { currentUser } from "@clerk/nextjs/server";

export const fetchUsers = async () => {
  try {
    const clerkUser = await currentUser();
    console.log("Clerk user fetched:", clerkUser);

    if (!clerkUser || !clerkUser.id) {
      console.error("No authenticated clerk user found");
      return null;
    }

    let mongoUser = await prisma.user.findUnique({
      where: { clerkUserId: clerkUser.id },
    });
    console.log("Mongo user:", mongoUser);

    if (!mongoUser) {
      const username =
        clerkUser.username ??
        `${clerkUser.firstName ?? ""} ${clerkUser.lastName ?? ""}`.trim();
      const newUserData = {
        clerkUserId: clerkUser.id,
        username,
        email: clerkUser.emailAddresses?.[0]?.emailAddress,
        profilePic: clerkUser.imageUrl,
      };
      mongoUser = await prisma.user.create({ data: newUserData });
      console.log("Created new user:", mongoUser);
    }

    const quizResults = await prisma.quizResult.findMany({
      where: { userId: mongoUser.id },
    });
    console.log("Quiz results:", quizResults);

    return { data: { user: mongoUser, quizResults } };
  } catch (error) {
    console.error("fetchUsers error:", error);
    return null;
  }
};
