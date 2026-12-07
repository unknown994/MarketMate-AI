import { describe, expect, it } from 'vitest';
import {
  contentGenerationResponseSchema,
  offerGenerationResponseSchema,
} from './apiSchemas';

describe('API response validation', () => {
  it('accepts a complete content response and rejects missing mode metadata', () => {
    const response = {
      primary_content: 'A new seasonal drink is here.',
      alternatives: [],
      hashtags: [],
      suggested_cta: 'Visit us today',
      posting_strategy: 'Share during morning hours.',
      mode: 'demo',
    };

    expect(contentGenerationResponseSchema.safeParse(response).success).toBe(true);
    expect(
      contentGenerationResponseSchema.safeParse({
        ...response,
        mode: undefined,
      }).success,
    ).toBe(false);
  });

  it('accepts generated offers before they receive local record metadata', () => {
    const response = {
      mode: 'live',
      offers: [{
        title: 'Seasonal bundle',
        mechanic: 'Pair the drink with a pastry.',
        why_it_may_work: 'It offers a useful combination.',
        audience: 'Nearby customers',
        benefit: 'A convenient pairing',
        risks: ['Check costs first.'],
        duration: 'One week',
        resulting_gross_margin_percent: null,
        margin_warning: 'Cost was not provided.',
      }],
    };

    expect(offerGenerationResponseSchema.safeParse(response).success).toBe(true);
  });
});
