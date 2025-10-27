"use client";
import { UserButton } from "@clerk/nextjs";
import Link from "next/link";
import Image from "next/image";
import { MdQuiz } from "react-icons/md";
import UserMenu from "./UserMenu";

const Navbar = () => {
  return (
    <div className="pt-2 w-full">
      <div className="max-w-[1500px] mx-auto w-[90%] flex justify-between items-center border-b pb-5">
        {/* Left side */}
        <div className="flex items-center gap-3">
          <Link href={"/"} className="flex gap-1 items-center text-2xl">
            <h1 className="text-dark font-bold">Brain Bytes</h1>
            <MdQuiz className="text-primary hidden md:inline" />
          </Link>
        </div>

        {/* Center logo */}
        <div className="flex flex-col items-center">
          <Image
            src="/images.jpg" // Use .jpg as available; rename file if needed
            alt="R P Sarathy Institute Logo"
            width={300}
            height={30}
            className="object-contain"
          />
          {/* <span className="mt-2 bg-primary px-5 py-1 rounded-md text-white text-center md:block hidden">
            R P Sarathy Institute of Technology
          </span> */}
        </div>

        {/* Right side */}
        <div className="flex items-center gap-3 justify-end">
          <UserMenu />
          <UserButton />
        </div>
      </div>
    </div>
  );
};

export default Navbar;
