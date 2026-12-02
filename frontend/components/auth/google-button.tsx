"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";

import { googleSignInAction } from "@/app/(auth)/actions";
import { GoogleIcon } from "@/components/google-icon";
import { Button } from "@/components/ui/button";
import type { AuthFormState } from "@/lib/auth-types";

const initialState: AuthFormState = {};

export function GoogleButton({ callbackUrl }: { callbackUrl?: string }) {
  const [state, formAction, pending] = useActionState(
    googleSignInAction,
    initialState,
  );

  return (
    <div className="space-y-2">
      <form action={formAction}>
        <input
          type="hidden"
          name="callbackUrl"
          value={callbackUrl ?? "/dashboard"}
        />
        <Button
          type="submit"
          variant="outline"
          className="h-10 w-full"
          disabled={pending}
        >
          {pending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <GoogleIcon className="size-4" />
          )}
          Continue with Google
        </Button>
      </form>
      {state.error ? (
        <p role="alert" className="text-center text-xs text-destructive">
          {state.error}
        </p>
      ) : null}
    </div>
  );
}
