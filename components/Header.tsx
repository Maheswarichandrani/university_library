"use client";

import { cn, getInitials } from "@/lib/utils";
import { Session } from "next-auth";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Avatar, AvatarFallback } from "./ui/avatar";

const Header = ({ session } : {session: Session}) => {

    const pathname = usePathname();

    return (
        <header className="my-10 flex justify-between gap-8">
            <Link href="/">
                <Image src={"/icons/logo.svg"} alt="" width={50} height={50} />
            </Link>

            <ul className="flex flex-row items-center gap-8">
                <Link href="library" className={cn('text-base cursor-pointer capitalize', pathname === "/library" ? 'text-light-200' : 'text-light-100')}>
                    Library
                </Link>

                <Link href="/my-profile">
                    <Avatar>
                        <AvatarFallback className="bg-amber-100 text-black font-semibold">
                            {(session.user?.name) ? getInitials(session.user.name) : "U"}
                        </AvatarFallback>
                    </Avatar>
                </Link>
            </ul>
        </header>
    )
}

export default Header;