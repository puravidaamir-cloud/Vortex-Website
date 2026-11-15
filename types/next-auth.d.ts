import type { DefaultSession } from "next-auth";
import type { Role } from "@/lib/generated/prisma/enums";

declare module "next-auth" {
  /** Returned by the Credentials `authorize` callback. */
  interface User {
    role: Role;
    sessionVersion: number;
  }

  interface Session {
    user: {
      id: string;
      role: Role;
    } & DefaultSession["user"];
  }
}

// next-auth/jwt only re-exports this interface, so augment its origin.
declare module "@auth/core/jwt" {
  interface JWT {
    uid: string;
    role: Role;
    /** User.sessionVersion at sign-in; a mismatch ends the session. */
    sv: number;
    /** Epoch ms of the last database re-check. */
    checkedAt: number;
  }
}
