import { isOn } from "@/options/features";
import type { Options } from "@/options/storage";
import { PAGE, pageOf } from "./page";

const NAVIGATED = ["popstate", "state-navigateend", "yt-navigate-finish"];

const shortsId = (pathname: string): string | undefined => {
  const [, kind, id] = pathname.split("/");

  return kind?.toLowerCase() === "shorts" ? id : undefined;
};

const destination = (
  options: Options,
  pathname: string,
): string | undefined => {
  const id = shortsId(pathname);
  if (id && isOn(options, ["shorts", "redirectToVideo"]))
    return `/watch?v=${id}`;

  if (pathname === "/" && isOn(options, ["homeFeed", "openSubscriptions"]))
    return "/feed/subscriptions";

  return undefined;
};

export const setupNavigation = (
  getOptions: () => Options | undefined,
  onNavigate: () => void,
) => {
  let redirected = false;

  const update = () => {
    const { pathname } = window.location;
    document.documentElement.setAttribute(PAGE, pageOf(pathname));

    const options = getOptions();
    const target = options && destination(options, pathname);

    if (target && !redirected) {
      redirected = true;
      window.location.replace(target);
    }
  };

  for (const event of NAVIGATED)
    window.addEventListener(event, () => {
      update();
      onNavigate();
    });
  update();

  return { update };
};
