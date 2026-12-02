import Landing from "./landing";
import { landingFontClass } from "./landing-fonts";
import { landingMetadata } from "./landing-meta";

export const metadata = landingMetadata("ru");

export default function Home() {
  return (
    <div className={landingFontClass}>
      <Landing locale="ru" />
    </div>
  );
}
