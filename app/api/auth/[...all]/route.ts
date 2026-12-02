import { auth } from "@/lib/auth"; // path to your auth file
import { toNextJsHandler } from "better-auth/next-js";

// better-auth resolves its base URL from the BETTER_AUTH_URL env var
// automatically. Do not derive/override it from the request's Host header
// here — that would let a spoofed Host header redirect password-reset
// links (and any other auth-generated URLs) to an attacker-controlled
// origin, and process.env mutation is process-global so it can also race
// across concurrent requests.
export const { GET, POST } = toNextJsHandler(auth);