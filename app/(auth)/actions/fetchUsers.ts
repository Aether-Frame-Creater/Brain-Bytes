"use server";
import { prisma } from "@/lib/prisma";
import { currentUser } from "@clerk/nextjs/server";

export const fetchUsers = async () => {
  try {
    const clerkUser = await currentUser();
    if (!clerkUser) {
      console.log("No clerk user found");
      return null;
    }
    console.log("Clerk user:", clerkUser.id);

    let mongoUser = await prisma.user.findUnique({
      where: {
        clerkUserId: clerkUser.id,
      },
    });
    console.log("Mongo user:", mongoUser);

    if (!mongoUser) {
      let username =
        clerkUser.username || `${clerkUser.firstName} ${clerkUser.lastName}`;
      const newUser = {
        clerkUserId: clerkUser.id,
        username,
        email: clerkUser.emailAddresses?.[0]?.emailAddress,
        profilePic: clerkUser.imageUrl,
      };
      mongoUser = await prisma.user.create({
        data: newUser,
      });
      console.log("Created new user in MongoDB:", mongoUser);
    }

    const quizResults = await prisma.quizResult.findMany({
      where: {
        userId: mongoUser.id,
      },
    });
    console.log("Quiz results:", quizResults);

    return {
      data: {
        user: mongoUser,
        quizResults,
      },
    };
  } catch (error) {
    console.error("Error in fetchUsers:", error);
  }
  return null;
};
