export function useIdeApi() {
  const config = useRuntimeConfig();

  return $fetch.create({
    baseURL: config.app.baseURL,
  });
}
