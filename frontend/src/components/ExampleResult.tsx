import TitleMeter from './TitleMeter.tsx';

// Taken from a real run, so the home page promises only what the app does
const ASIN = 'B08N5WRWNW';
const BEFORE =
  'Apple 2020 MacBook Pro (13.3-inch/33.78 cm, M1 chip with 8‑core CPU and 8‑core GPU, 8GB RAM, 512GB SSD) - Space Grey';
const AFTER = 'Apple 2020 MacBook Pro 13.3-Inch Laptop M1 8GB RAM 512GB SSD Space Grey';

/** Shows what the app does to a title before the user has run anything. */
export default function ExampleResult() {
  return (
    <figure className="example">
      <div className="example__columns">
        <div>
          <p className="example__label">On Amazon</p>
          <p className="copy-title">{BEFORE}</p>
          <TitleMeter length={BEFORE.length} />
        </div>
        <div>
          <p className="example__label">Optimized</p>
          <p className="copy-title">{AFTER}</p>
          <TitleMeter length={AFTER.length} />
        </div>
      </div>
      <figcaption>
        The title from a real run of <span className="mono">{ASIN}</span>. Amazon has limited most titles to
        75 characters since July 2026.
      </figcaption>
    </figure>
  );
}
