import { useState } from 'react';

interface ExpandableTextProps {
  text: string;
  limit: number;
  className?: string;
}

/**
 * Shows a shortened paragraph with a "Read more" button.
 * Short paragraphs are shown in full with no button.
 */
export function ExpandableText({ text, limit, className = 'idea-description' }: ExpandableTextProps) {
  const [expanded, setExpanded] = useState(false);
  const isLong = text.length > limit;
  const preview = text.slice(0, limit).trimEnd() + '…';

  return (
    <div className="expandable-text">
      <p className={className}>{expanded || !isLong ? text : preview}</p>

      {isLong && (
        <button
          type="button"
          className="read-more-button"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? 'Show less' : 'Read more'}
        </button>
      )}
    </div>
  );
}
