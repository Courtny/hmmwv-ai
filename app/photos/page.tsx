import Link from "next/link";
import { coldWinter, COLD_WINTER_PATH } from "@/lib/archivePhotos";
import { photos } from "@/lib/data";
import { PhotoFigure } from "@/lib/ui";
import { pageMeta } from "@/lib/seo";
export const metadata = pageMeta({ title: "Humvee (HMMWV) photos with captions and credits", description: `${photos.length} Humvee photos and diagrams, each with its printed caption and photo credit.`, path: "/photos/" });
export default function Photos() {
  return <div className="wrap"><section className="sec"><div className="kicker">{photos.length} images</div><h1>Photos</h1>
    <Link href={COLD_WINTER_PATH} className="card"><strong>Cold Winter '87: Marine HMMWVs in Norway</strong><span className="mono">{coldWinter.length} National Archives photos from 1987</span></Link>
    <div className="grid">{photos.map((p) => <PhotoFigure key={p.id} p={p} thumb />)}</div></section></div>;
}
