"use server";

import { signIn } from "@/auth";
import { db } from "@/database/drizzle";
import { users } from "@/database/schema";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import ratelimit from "../upstash";
import { redirect } from "next/navigation";
import { headers } from "next/headers";

export const signInWithCredentials = async (params: Pick<AuthCredentials, "email" | "password">) => {

    const ip = (await headers()).get("x-forwarded-for") || "127.0.0.1";
    const { success } = await ratelimit.limit(ip);

    if (!success) return redirect("/too-fast");
    
    const { email, password } = params;

    try {
        const result = await signIn("credentials", {
            email,
            password,
            redirect: false,
        })

        if (result?.error) {
            return { success: false, message: result.error };
        }
        return { success: true, message: "Signed in successfully" };

    } catch (error) {
        console.log(error, "Sign in error");
        return { success: false, message: "An error occurred during sign in" };
    }
}

export const signUp = async (params: AuthCredentials) => {

    const ip = (await headers()).get("x-forwarded-for") || "127.0.0.1";
    const { success } = await ratelimit.limit(ip);

    if (!success) return redirect("/too-fast");

    try {
        const { fullName, email, password, universityId, universityCard } = params;

        console.log('SignUp: Starting user lookup for email:', email);

        const existingUser = await db
            .select()
            .from(users)
            .where(eq(users.email, email))
            .limit(1);

        console.log('SignUp: User lookup completed, found:', existingUser.length, 'users');

        if (existingUser.length > 0) {
            return { success: false, message: "User with this email already exists" };
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        await db.insert(users).values({
            fullName,
            email,
            password: hashedPassword,
            universityId,
            universityCard,
        });

        await signInWithCredentials({ email, password });
        return { success: true, message: "User registered successfully" };

    } catch (error) {
        console.error('SignUp error details:', error);
        return { success: false, message: "An error occurred during registration" };
    }
}