import React from 'react';

function renderInlineBold(str: string): React.ReactNode {
  const parts = str.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, idx) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={idx} style={{ fontWeight: 800 }}>
        {part.slice(2, -2)}
      </strong>
    ) : (
      part
    )
  );
}

export function stripChatMarkdown(text: string): string {
  return String(text || '').replace(/[*#`_>]/g, '').trim();
}

export function renderFormattedChatText(text: string, isUser = false): React.ReactNode {
  const lines = String(text || '').split('\n');
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.32rem' }}>
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} style={{ height: '0.35rem' }} />;

        if (trimmed.startsWith('•') || trimmed.startsWith('- ')) {
          const content = trimmed.replace(/^[•-]\s*/, '');
          return (
            <div key={idx} style={{ display: 'flex', gap: '0.45rem', alignItems: 'flex-start', paddingLeft: '0.2rem' }}>
              <span style={{ color: isUser ? '#bfdbfe' : '#0284c7', fontWeight: 900, lineHeight: 1.55 }}>•</span>
              <span style={{ lineHeight: 1.58 }}>{renderInlineBold(content)}</span>
            </div>
          );
        }

        const numMatch = trimmed.match(/^([०-९\d]+[.)])\s*(.*)$/);
        if (numMatch) {
          return (
            <div key={idx} style={{ display: 'flex', gap: '0.45rem', alignItems: 'flex-start', paddingLeft: '0.2rem' }}>
              <span style={{ color: isUser ? '#dbeafe' : '#0f766e', fontWeight: 800, minWidth: '1.25rem', lineHeight: 1.55 }}>
                {numMatch[1]}
              </span>
              <span style={{ lineHeight: 1.58 }}>{renderInlineBold(numMatch[2])}</span>
            </div>
          );
        }

        return (
          <p key={idx} style={{ margin: 0, lineHeight: 1.62 }}>
            {renderInlineBold(trimmed)}
          </p>
        );
      })}
    </div>
  );
}
