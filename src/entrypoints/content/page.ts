import type { Page } from "@/options/schema";

export const PAGE = "data-sy-path";

export const pageOf = (pathname: string): Page => {
  const path = pathname.toLowerCase();

  if (path === "/") return "home";
  if (path.startsWith("/feed/subscriptions")) return "subscriptions";
  if (path.startsWith("/watch")) return "watch";
  if (path.startsWith("/results")) return "search";
  if (
    path.startsWith("/@") ||
    path.startsWith("/channel") ||
    path.startsWith("/c/") ||
    path.startsWith("/user")
  )
    return "channel";

  return "other";
};

export const currentPage = (): Page =>
  (document.documentElement.getAttribute(PAGE) as Page | null) ?? "other";
