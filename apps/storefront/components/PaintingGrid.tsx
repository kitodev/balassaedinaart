import type { Painting } from "@/lib/paintings/map";
import { PaintingCard } from "./PaintingCard";

/** A grid of painting cards (home, gallery, archive) – the first few images load with priority. */
type Props = {
  paintings: Painting[];
  priorityCount?: number;
  /** Heading level of the painting titles: 2 right under the page's h1, 3 inside a section with an h2 */
  headingLevel?: 2 | 3;
};

export function PaintingGrid({ paintings, priorityCount = 3, headingLevel = 3 }: Props) {
  return (
    <ul className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
      {paintings.map((painting, index) => (
        <li key={painting.id}>
          <PaintingCard painting={painting} priority={index < priorityCount} headingLevel={headingLevel} />
        </li>
      ))}
    </ul>
  );
}
