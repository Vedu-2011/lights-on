/** The end of the page: one thing to do. A plain GET form, so it works with JavaScript off. */
export function Closing() {
  return (
    <section className="hm-close" aria-labelledby="close-title">
      <div className="wrap hm-cols">
        <h2 id="close-title">Look up a home before the storm gets there.</h2>
        <form action="/find" method="get" role="search" className="field">
          <label htmlFor="hm-q" className="sr-only">
            Home name, city or ZIP code
          </label>
          <input id="hm-q" name="q" type="search" placeholder="Home name, city or ZIP" maxLength={80} autoComplete="off" />
          <button className="btn" type="submit">
            Find a home
          </button>
        </form>
      </div>
    </section>
  );
}
