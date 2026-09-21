export default defineNuxtRouteMiddleware(async (to) => {
  if (to.path === "/login") {
    return;
  }

  const config = useRuntimeConfig();
  const session = await useRequestFetch()("/api/auth/get-session", {
    baseURL: config.app.baseURL,
  }).catch(() => null);

  if (!session) {
    return navigateTo({
      path: "/login",
      query: { redirect: to.fullPath },
    });
  }
});
