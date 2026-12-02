type LegalBlock =
  | { type: 'h2'; number: string; text: string }
  | { type: 'h3'; number?: string; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'meta'; text: string }
  | { type: 'p'; text: string };

const SECTION_HEADING = /^(\d+)\.\s+(.+)$/;
const SUBSECTION_HEADING = /^(\d+\.\d+)\.\s+(.+)$/;
const BULLET = /^•\s*/;
const ORDERED_ITEM = /^\d+\.\s+/;
const META_LINE = /^[^:\n]{2,80}:/;

/**
 * The legal copy lives in the dictionaries as a single template literal so it
 * stays easy to edit in both languages. This turns its blank-line separated
 * blocks into semantic headings, lists and paragraphs.
 *
 * Conventions:
 * - blank lines separate blocks
 * - "1. Title" and "1.1. Title" become headings
 * - lines starting with "•" become bullet lists
 * - consecutive "1. item" lines become ordered lists
 */
function parseLegalContent(content: string): LegalBlock[] {
  const rawBlocks = content
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);

  return rawBlocks.flatMap<LegalBlock>((raw) => {
    const lines = raw
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    if (lines.every((line) => BULLET.test(line))) {
      return [{ type: 'ul', items: lines.map((line) => line.replace(BULLET, '')) }];
    }

    if (lines.length > 1 && lines.every((line) => ORDERED_ITEM.test(line))) {
      return [{ type: 'ol', items: lines.map((line) => line.replace(ORDERED_ITEM, '')) }];
    }

    if (lines.length === 1) {
      const line = lines[0];

      const subsection = line.match(SUBSECTION_HEADING);
      if (subsection) {
        return [{ type: 'h3', number: subsection[1], text: subsection[2] }];
      }

      const section = line.match(SECTION_HEADING);
      if (section && !/[.:]$/.test(line)) {
        return [{ type: 'h2', number: section[1], text: section[2] }];
      }

      // "Option A – ...:" / "Opción A – ...:" label the deletion steps.
      if (/^(option|opción)\b/i.test(line) && line.endsWith(':')) {
        return [{ type: 'h3', text: line.slice(0, -1) }];
      }

      return [{ type: 'p', text: line }];
    }

    if (lines.every((line) => META_LINE.test(line))) {
      return [{ type: 'meta', text: lines.join('\n') }];
    }

    // Multi-line blocks such as the contact address.
    return [{ type: 'p', text: lines.join('\n') }];
  });
}

function Heading({ block }: { block: Extract<LegalBlock, { type: 'h2' | 'h3' }> }) {
  const isSection = block.type === 'h2';
  const number = 'number' in block ? block.number : undefined;
  const id = number ? `section-${number}` : undefined;

  if (isSection) {
    return (
      <h2
        id={id}
        className="font-outfit text-2xl md:text-3xl font-semibold text-pantone-blue dark:text-white mt-12 mb-4 scroll-mt-28"
      >
        <span className="text-pantone-blue/40 dark:text-white/30 mr-3 tabular-nums">{number}.</span>
        {block.text}
      </h2>
    );
  }

  return (
    <h3
      id={id}
      className="font-outfit text-xl font-semibold text-pantone-blue dark:text-white mt-8 mb-3 scroll-mt-28"
    >
      {number && (
        <span className="text-pantone-blue/40 dark:text-white/30 mr-2 tabular-nums">{number}.</span>
      )}
      {block.text}
    </h3>
  );
}

function ContentsList({
  sections,
  className,
}: {
  sections: Extract<LegalBlock, { type: 'h2' }>[];
  className?: string;
}) {
  return (
    <ul className={`space-y-2.5 text-sm ${className ?? ''}`}>
      {sections.map((section) => (
        <li key={section.number}>
          <a
            href={`#section-${section.number}`}
            className="flex gap-2 text-pantone-text/70 dark:text-white/60 hover:text-pantone-blue dark:hover:text-white transition-colors"
          >
            <span className="tabular-nums text-pantone-blue/40 dark:text-white/30">{section.number}.</span>
            <span>{section.text}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export default function LegalContent({
  content,
  contentsLabel,
}: {
  content: string;
  contentsLabel: string;
}) {
  const blocks = parseLegalContent(content);
  const sections = blocks.filter(
    (block): block is Extract<LegalBlock, { type: 'h2' }> => block.type === 'h2',
  );
  const showContents = sections.length > 2;

  return (
    <div
      className={
        showContents
          ? 'grid gap-10 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-14'
          : undefined
      }
    >
      {showContents && (
        <>
          <aside className="hidden lg:block">
            <nav
              aria-label={contentsLabel}
              className="sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto pr-2"
            >
              <p className="font-outfit text-sm font-semibold uppercase tracking-wider text-pantone-blue dark:text-white mb-3">
                {contentsLabel}
              </p>
              <ContentsList sections={sections} className="border-l border-pantone-blue/10 pl-4" />
            </nav>
          </aside>

          <details className="lg:hidden mb-8 rounded-2xl border border-pantone-blue/10 bg-white/60 dark:bg-white/5 px-5 py-4">
            <summary className="font-outfit text-sm font-semibold uppercase tracking-wider text-pantone-blue dark:text-white cursor-pointer">
              {contentsLabel}
            </summary>
            <ContentsList sections={sections} className="mt-4" />
          </details>
        </>
      )}

      <div className="min-w-0 text-pantone-text/80 dark:text-white/70">
        {blocks.map((block, index) => {
          if (block.type === 'h2' || block.type === 'h3') {
            return <Heading key={index} block={block} />;
          }

          if (block.type === 'ul') {
            return (
              <ul key={index} className="list-disc pl-6 space-y-2 mb-5 marker:text-pantone-blue/60">
                {block.items.map((item, itemIndex) => (
                  <li key={itemIndex}>{item}</li>
                ))}
              </ul>
            );
          }

          if (block.type === 'ol') {
            return (
              <ol key={index} className="list-decimal pl-6 space-y-2 mb-5 marker:text-pantone-blue/60">
                {block.items.map((item, itemIndex) => (
                  <li key={itemIndex}>{item}</li>
                ))}
              </ol>
            );
          }

          if (block.type === 'meta') {
            return (
              <p
                key={index}
                className="text-sm text-pantone-text/60 dark:text-white/60 mb-8 whitespace-pre-line"
              >
                {block.text}
              </p>
            );
          }

          return (
            <p key={index} className="leading-relaxed mb-4 whitespace-pre-line">
              {block.text}
            </p>
          );
        })}
      </div>
    </div>
  );
}
