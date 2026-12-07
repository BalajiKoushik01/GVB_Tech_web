import { pageMetadata } from "@/lib/seo";
import Studio from './Studio';

export const metadata=pageMetadata("/tools/weavecore","Free WeaveCore Saree Design & Indexed BMP Editor","Try WeaveCore in your browser. Edit silk saree artwork, inspect repeats, refine indexed colours and export 8-bit BMP designs.");

export default function WeaveCoreTrial() {
  return (
    <>
      <section className="weavecore-intro">
        <div>
          <p className="weavecore-kicker">GVB TECH · TEXTILE DESIGN</p>
          <h1>Try WeaveCore</h1>
          <p>Edit silk saree artwork, inspect repeats, and export an indexed BMP. Start with the sample design or open an image from your device.</p>
        </div>
      </section>
      <Studio />
    </>
  );
}
