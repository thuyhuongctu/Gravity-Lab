import { ExternalLink } from "lucide-react";
import { tr } from "@/lib/prefs";
import { PLAY_APP } from "@/lib/play-app";

const PLAY_URL = "https://play.google.com/store/apps/details?id=io.github.thuyhuongctu.gravitylab";
const MS_STORE_URL = "https://apps.microsoft.com/detail/9NW2Q9V7B5F9";

/** Where to install the app. Hidden in the Google Play edition, whose readers already have it. */
export function StoreLinks() {
  if (PLAY_APP) return null;
  const stores: Array<[string, string, string]> = [
    ["Google Play", tr("Điện thoại Android", "Android phones"), PLAY_URL],
    ["Microsoft Store", tr("Máy tính Windows", "Windows PCs"), MS_STORE_URL],
  ];
  return (
    <div className="mt-4 border-t border-line pt-4">
      <h3 className="text-sm font-semibold">{tr("Tải ứng dụng miễn phí", "Get the free app")}</h3>
      <ul className="mt-2 flex flex-wrap gap-2">
        {stores.map(([name, device, url]) => (
          <li key={url}>
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="noir-raise inline-flex min-h-12 items-center gap-2 rounded-full px-4 text-ink"
            >
              <span className="leading-tight">
                <span className="block text-sm font-semibold">{name}</span>
                <span className="block text-xs text-muted">{device}</span>
              </span>
              <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
