import { createAuthClient } from "better-auth/react";
import { API_BASE_URL } from "./api";

export const authClient = createAuthClient({
  baseURL: API_BASE_URL,
  fetchOptions: {
    credentials: "include",
  },
});

export interface AppSessionUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  role?: string;
  status?: string;
  demoFaceCheckCompletedAt?: string | Date | null;
  createdAt: string | Date;
}

