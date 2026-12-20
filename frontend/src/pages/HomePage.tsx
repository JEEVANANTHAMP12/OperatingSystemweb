import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

import { BlobCastLanding } from "@/src/components/landing/BlobCastLanding";
import { useAuth } from "@/lib/auth-context";

export function HomePage() {
  const { user, isAdmin, isPasswordRecovery, loading } = useAuth();
  const isAuthenticated = Boolean(user);
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && isAuthenticated) {
      if (isPasswordRecovery) {
        navigate("/reset-password", { replace: true });
        return;
      }
      navigate(isAdmin ? "/admin" : "/dashboard", { replace: true });
    }
  }, [loading, isAuthenticated, isAdmin, isPasswordRecovery, navigate]);

  return <BlobCastLanding />;
}
