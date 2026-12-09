import { describe, expect, it } from 'vitest';
import { mapsLink } from '../src/lib/google';

describe('Google deep links', () => {
  it('builds a Maps link for valid coordinates', () => {
    expect(mapsLink(12.9718, 77.5948)).toBe(
      'https://www.google.com/maps/search/?api=1&query=12.9718,77.5948'
    );
  });
  it('rejects missing or out-of-range coordinates', () => {
    expect(mapsLink(undefined, 10)).toBeNull();
    expect(mapsLink(91, 10)).toBeNull();
    expect(mapsLink(10, -181)).toBeNull();
    expect(mapsLink(Number.NaN, 10)).toBeNull();
  });
});
