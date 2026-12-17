/** Simple page shell: title block + body text, in the site's look. */
export function PlainPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="title">
      <div className="wrap">
        <h1>{title}</h1>
        <p className="sub">{children}</p>
      </div>
    </section>
  );
}
