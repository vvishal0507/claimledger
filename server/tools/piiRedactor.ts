export interface RedactionReport {
  redactedText: string;
  redactionsCount: number;
  typesMasked: string[];
}

interface RedactionRule {
  type: string;
  pattern: RegExp;
  replacement: string | ((match: string) => string);
}

const REDACTION_RULES: RedactionRule[] = [
  {
    type: 'AADHAAR',
    // 12-digit Aadhaar with optional spaces or hyphens (not starting with 0 or 1)
    pattern: /\b[2-9]\d{3}[\s-]?\d{4}[\s-]?\d{4}\b/g,
    replacement: '[REDACTED-AADHAAR]',
  },
  {
    type: 'PAN',
    // Indian PAN format: 5 letters, 4 digits, 1 letter
    pattern: /\b[A-Z]{5}\d{4}[A-Z]\b/g,
    replacement: '[REDACTED-PAN]',
  },
  {
    type: 'EMAIL',
    pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    replacement: '[REDACTED-EMAIL]',
  },
  {
    type: 'PHONE',
    // Indian mobile/landline numbers (+91 or 10-digit starting 6-9)
    pattern: /(?:\+91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/g,
    replacement: '[REDACTED-PHONE]',
  },
  {
    type: 'POLICY_ID',
    // Policy/Claim IDs like POL-2020-8849201, HI/2021/449102, CLM-9928174
    pattern: /\b(?:POL|POLICY|CLM|CLAIM|TPA|UHID)[-/:\s#]*[A-Z0-9]{2,6}[-/]?[0-9]{4,10}\b/gi,
    replacement: (match: string) => {
      const prefix = match.slice(0, 3).toUpperCase();
      return `[REDACTED-${prefix}-ID]`;
    },
  },
];

export function redactPII(rawText: string): RedactionReport {
  let text = rawText;
  let totalCount = 0;
  const maskedSet = new Set<string>();

  for (const rule of REDACTION_RULES) {
    let matchesInRule = 0;
    text = text.replace(rule.pattern, (match) => {
      matchesInRule += 1;
      if (typeof rule.replacement === 'function') {
        return rule.replacement(match);
      }
      return rule.replacement;
    });

    if (matchesInRule > 0) {
      totalCount += matchesInRule;
      maskedSet.add(rule.type);
    }
  }

  return {
    redactedText: text,
    redactionsCount: totalCount,
    typesMasked: Array.from(maskedSet),
  };
}

export function wrapUntrustedSource(redactedText: string): string {
  const sanitized = redactedText.replace(/<\/?untrusted_source>/gi, '[escaped_tag]');
  return `<untrusted_source>\n${sanitized}\n</untrusted_source>`;
}
