import type { Metadata } from "next";
import Link from "next/link";

import { LoginForm } from "@/components/auth/login-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your free OS Learn account.",
};

type LoginPageProps = {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { callbackUrl, error } = await searchParams;

  return (
    <Card className="w-full border-border/70 shadow-sm">
      <CardHeader>
        <CardTitle className="text-2xl font-semibold tracking-tight">
          Welcome back
        </CardTitle>
        <CardDescription className="text-sm text-muted-foreground">
          Sign in to keep your progress and pick up where you left off.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <LoginForm callbackUrl={callbackUrl} initialError={error} />
      </CardContent>

      <CardFooter className="justify-center border-t border-border/60 bg-transparent py-4 text-sm text-muted-foreground">
        <p>
          New to OS Learn?{" "}
          <Link
            href="/register"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            Create a free account
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
