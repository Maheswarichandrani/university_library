/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import {
    DefaultValues,
    FieldValues,
    FormProvider,
    Path,
    SubmitHandler,
    useForm,
    UseFormReturn,
} from "react-hook-form";
import { ZodObject } from "zod";

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { zodResolver } from "@hookform/resolvers/zod";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { FIELD_NAMES, FIELD_TYPES } from "@/constants";
import Link from "next/link";
import FileUpload from "./ImageUpload";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

interface Props<T extends FieldValues> {
    schema: ZodObject<any>;
    defaultValues: T;
    onSubmit: (data: T) => Promise<{ success: boolean; error?: string }>;
    type: "SIGN_IN" | "SIGN_UP";
}

const AuthForm = <T extends FieldValues>({ type, schema, defaultValues, onSubmit }: Props<T>) => {

    const router = useRouter();

    const isSignIn = type === "SIGN_IN";


    const form: UseFormReturn<T> = useForm({
        resolver: zodResolver(schema),
        defaultValues: defaultValues as DefaultValues<T>,
    });

    const handleSubmit: SubmitHandler<T> = async (data) => {
        const result = await onSubmit(data);

        if (result.success) {
            toast.success(isSignIn ? "You have Signed in successfully" : "Account created successfully");

            router.push("/");
        } else {
            toast.error(result.error || "An error occurred. Please try again.");
        }
    };

    return (
        <div className="flex flex-col gap-4">
            <h1 className="text-2xl font-semibold text-white">
                {isSignIn ? "Welcome back to BookWise" : "Create Your library account"}
            </h1>

            <p className="text-light-100">
                {isSignIn ? "Access the vast collection of resource, and stay updated" : "Please complete all fields and upload a valid university ID to gain access to the library"}
            </p>

            <FormProvider {...form}>
                <form onSubmit={form.handleSubmit(handleSubmit)} className="w-full space-y-6">
                    {Object.keys(defaultValues).map((field) => (
                        <FormField
                            key={field}
                            control={form.control}
                            name={field as Path<T>}
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="capitalize">
                                        {FIELD_NAMES[field.name as keyof typeof FIELD_NAMES] || field.name}
                                    </FormLabel>

                                    <FormControl>
                                        {field.name === "universityCard" ? (
                                            <FileUpload
                                                type="image"
                                                accept="image/*"
                                                placeholder="Upload your ID"
                                                folder="ids"
                                                variant="dark"
                                                onFileChange={field.onChange}
                                            />
                                        ) : (
                                            <Input
                                                required
                                                type={
                                                    FIELD_TYPES[field.name as keyof typeof FIELD_TYPES] || "text"
                                                }
                                                {...field}
                                                value={field.value as string}
                                                className="form-input"
                                            />
                                        )}
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        >
                        </FormField>
                    ))}

                    <Button type="submit" className="form-btn">
                        {isSignIn ? "Sign In" : "Sign Up"}
                    </Button>
                </form>
            </FormProvider>

            <p className="text-center text-base font-medium">
                {isSignIn ? "New to BookWise" : "Already have an account?"}

                <Link href={isSignIn ? '/sign-up' : '/sign-in'}
                    className="font-bold text-primary"
                >
                    {isSignIn ? "Create an account" : "Sign In"}
                </Link>
            </p>
        </div>
    )
}

export default AuthForm;