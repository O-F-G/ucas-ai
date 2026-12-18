import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Game from "@/components/Game";
import PixelIcon from "@/components/PixelIcon";
import { ICONS } from "@/components/sprites";
import { VIEW_COOKIE, isViewKey } from "@/lib/auth";
import { toView } from "@/lib/game";
import { loadState } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: PageProps<"/">) {
  const { key } = await searchParams;
  if (typeof key === "string" && key) redirect(`/api/auth?key=${encodeURIComponent(key)}`);

  const cookieStore = await cookies();
  if (!isViewKey(cookieStore.get(VIEW_COOKIE)?.value)) {
    return (
      <main className="grid min-h-dvh place-items-center p-6">
        <div className="panel flex max-w-sm flex-col items-center gap-4 p-8 text-center">
          <PixelIcon sprite={ICONS.chest} size={56} />
          <h1 className="text-shadow-px text-sm text-gold">LOCKED</h1>
          <p className="text-[9px] leading-relaxed text-[#aab4e8]">This chest needs a key. Open your private link to enter.</p>
        </div>
      </main>
    );
  }

  const view = toView(await loadState());
  return <Game initial={view} />;
}
