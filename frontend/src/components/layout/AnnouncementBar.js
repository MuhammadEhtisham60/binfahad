import { site } from "@/config/site";

export default function AnnouncementBar() {
  return (
    <div className="bg-bordeaux text-smoke text-center py-2 px-4 text-[0.68rem] sm:text-xs tracking-[0.28em] uppercase relative z-50">
      {site.announcement}
    </div>
  );
}
