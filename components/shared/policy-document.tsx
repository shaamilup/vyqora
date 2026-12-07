interface PolicySection {
  id: string
  title: string
  paragraphs: string[]
}

export function PolicyDocument({
  title,
  description,
  sections,
}: {
  title: string
  description: string
  sections: PolicySection[]
}) {
  return (
    <article className="space-y-8 rounded-2xl border border-border bg-card p-5 sm:p-8">
      <header className="space-y-3 border-b border-border pb-6">
        <p className="text-xs font-medium tracking-widest text-primary uppercase">
          VYQORA
        </p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {title}
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
        <p className="text-xs text-muted-foreground">
          Last updated: December 6, 2026
        </p>
      </header>
      <nav
        aria-label={`${title} sections`}
        className="flex flex-wrap gap-x-5 gap-y-2 text-sm"
      >
        {sections.map((section) => (
          <a
            key={section.id}
            href={`#${section.id}`}
            className="text-primary underline-offset-4 hover:underline"
          >
            {section.title}
          </a>
        ))}
      </nav>
      {sections.map((section) => (
        <section
          key={section.id}
          id={section.id}
          className="scroll-mt-6 space-y-3"
        >
          <h2 className="text-lg font-semibold">{section.title}</h2>
          {section.paragraphs.map((paragraph) => (
            <p
              key={paragraph}
              className="text-sm leading-7 text-muted-foreground"
            >
              {paragraph}
            </p>
          ))}
        </section>
      ))}
    </article>
  )
}
