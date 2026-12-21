export function sitePath(route: string) {
  return (process.env.NEXT_PUBLIC_BASE_PATH || "").replace(/\/$/, "") + route;
}
