import { CredentialsSignin } from "next-auth";

/**
 * Sign-in failure codes. Thrown from `authorize`; the login action reads
 * `error.code` and shows the matching `Auth.login.errors.*` message.
 */
export type LoginErrorCode =
  | "invalid_credentials"
  | "email_not_verified"
  | "account_disabled"
  | "rate_limited"
  | "unknown";

export class InvalidCredentials extends CredentialsSignin {
  code = "invalid_credentials" satisfies LoginErrorCode;
}
export class EmailNotVerified extends CredentialsSignin {
  code = "email_not_verified" satisfies LoginErrorCode;
}
export class AccountDisabled extends CredentialsSignin {
  code = "account_disabled" satisfies LoginErrorCode;
}
export class LoginRateLimited extends CredentialsSignin {
  code = "rate_limited" satisfies LoginErrorCode;
}

const KNOWN = new Set<string>(["invalid_credentials", "email_not_verified", "account_disabled", "rate_limited"]);

export function toLoginErrorCode(code: unknown): LoginErrorCode {
  return typeof code === "string" && KNOWN.has(code) ? (code as LoginErrorCode) : "unknown";
}
