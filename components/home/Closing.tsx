/** The end of the page: the lights come on, and one thing to do. A plain GET form, so it works with JavaScript off. */
export function Closing() {
  return (
    <section className="hm-close" aria-labelledby="close-title">
      <span className="hm-word" data-bgword aria-hidden="true">
        Lights on
      </span>
      <div className="wrap">
        <h2 id="close-title" data-close>
          Look up a home before the storm gets there.
        </h2>
        <form action="/find" method="get" role="search" className="field">
          <label htmlFor="hm-q" className="sr-only">
            Home name, city or ZIP code
          </label>
          <input id="hm-q" name="q" type="search" placeholder="Home name, city or ZIP" maxLength={80} autoComplete="off" />
          <button className="btn" type="submit" data-magnetic>
            Find a home
          </button>
        </form>
      </div>
    </section>
  );
}
