import { createAuthClient } from "better-auth/vue";

const authBaseURL = import.meta.client ? `${window.location.origin}/ide` : undefined;

// The IDE is mounted at /ide on the Velclaw platform. The server-side session
// checks use useRequestFetch(), while the browser client targets the same base path.
export const authClient = createAuthClient({
  baseURL: authBaseURL,
});
