import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type PropsWithChildren,
} from "react";

import {
  login,
  register,
  sessionSchema,
  type Session,
  type SignInInput,
  type SignUpInput,
} from "@/api/auth";
import { ApiError } from "@/api/client";
import { queryClient } from "@/api/queryClient";
import { deleteAllDrafts } from "@/ui/drafts";

import { clearSession, readSession, writeSession } from "./sessionStorage";

type AuthContextValue = {
  isRestoring: boolean;
  session: Session | null;
  signIn: (input: SignInInput) => Promise<void>;
  signUp: (input: SignUpInput) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function restoreSession(): Promise<Session | null> {
  try {
    const stored = await readSession();
    return stored ? sessionSchema.parse(JSON.parse(stored)) : null;
  } catch {
    await clearSession().catch(() => undefined);
    return null;
  }
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [isRestoring, setIsRestoring] = useState(true);
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    void restoreSession().then((restored) => {
      setSession(restored);
      setIsRestoring(false);
    });
  }, []);

  const signIn = useCallback(async (input: SignInInput) => {
    const newSession = await login(input);
    await writeSession(JSON.stringify(newSession)).catch(() => undefined);
    setSession(newSession);
  }, []);

  const signUp = useCallback(
    async (input: SignUpInput) => {
      await register(input);
      await signIn({ email: input.email, password: input.password });
    },
    [signIn],
  );

  const endSession = useCallback(() => {
    setSession(null);
    queryClient.clear();
    deleteAllDrafts();
  }, []);

  const signOut = useCallback(async () => {
    await clearSession();
    endSession();
  }, [endSession]);

  useEffect(() => {
    const endSessionIfExpired = (error: unknown) => {
      if (error instanceof ApiError && error.status === 401) {
        endSession();
        void clearSession().catch(() => undefined);
      }
    };

    const stopWatchingQueries = queryClient
      .getQueryCache()
      .subscribe((event) => {
        if (event.type === "updated" && event.action.type === "error") {
          endSessionIfExpired(event.action.error);
        }
      });
    const stopWatchingMutations = queryClient
      .getMutationCache()
      .subscribe((event) => {
        if (event.type === "updated" && event.action.type === "error") {
          endSessionIfExpired(event.action.error);
        }
      });

    return () => {
      stopWatchingQueries();
      stopWatchingMutations();
    };
  }, [endSession]);

  return (
    <AuthContext value={{ isRestoring, session, signIn, signUp, signOut }}>
      {children}
    </AuthContext>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return value;
}

export function useAccessToken() {
  return useAuth().session?.accessToken ?? "";
}
