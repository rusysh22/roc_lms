/** Plain text from the CMS. A line starting with "# " is a heading. */
export function Legal({ title, text }: { title: string; text: string }) {
  return (
    <article className="wrap max-w-3xl pt-10 sm:pt-16">
      <h1 className="text-4xl sm:text-5xl">{title}</h1>
      {text.split("\n").filter((l) => l.trim()).map((l, i) => l.startsWith("# ")
        ? <h2 key={i} className="mt-9 text-2xl">{l.slice(2)}</h2>
        : <p key={i} className="mt-3 text-[1.0625rem] leading-7">{l}</p>)}
    </article>
  );
}
