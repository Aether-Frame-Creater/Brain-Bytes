"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useUser } from "@clerk/nextjs";

type Props = {
  children: React.ReactNode;
};

export default function LayoutProvider({ children }: Props) {
  const pathname = usePathname();
  const { user, isLoaded, isSignedIn } = useUser();

  useEffect(() => {
    if (isLoaded) {
      console.log("LayoutProvider loaded:", {
        path: pathname,
        userId: user?.id,
        signedIn: isSignedIn,
      });
    }
  }, [pathname, isLoaded, isSignedIn, user]);

  return (
    <>
      {/* Show Navbar/Footers except on auth screens */}
      {!pathname.startsWith("/sign-in") && <Navbar />}
      <main>{children}</main>
      {!pathname.startsWith("/sign-in") && <Footer />}
    </>
  );
}
