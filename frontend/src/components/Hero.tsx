/** The opening statement, shown until the first search. */
export default function Hero() {
  return (
    <div className="hero">
      <h2>
        Rewrite any Amazon listing{' '}
        <span className="hero__accent">
          to fit today’s rules
          <svg viewBox="0 0 400 14" preserveAspectRatio="none" aria-hidden="true">
            <path d="M2 11 Q200 -3 398 11" vectorEffect="non-scaling-stroke" />
          </svg>
        </span>
      </h2>
      <p>
        Enter an ASIN. The app fetches the live listing, rewrites it with AI, checks the new copy against
        Amazon’s listing rules and shows both versions side by side.
      </p>
    </div>
  );
}
