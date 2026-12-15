import { describe, expect, it } from 'vitest';
import { storyByline, storyFileName, storyPlainText, storyPrintHtml, wrapLines } from './storyExport.js';

const story = {
  title: 'Cruising',
  pages: [
    { type: 'opening', text: 'Standing was good.' },
    { type: 'body', text: '  ' },
    { type: 'closing', text: 'Soon, little cruiser, soon.' },
  ],
};

describe('storyByline', () => {
  it('leaves out a stand-in name', () => {
    expect(storyByline({ month: 10, babyName: 'Mira' })).toBe('Month 10 · Mira');
    expect(storyByline({ month: 10, babyName: 'Your little one' })).toBe('Month 10');
    expect(storyByline({ month: 10, babyName: 'little one' })).toBe('Month 10');
    expect(storyByline({})).toBe('');
  });
});

describe('storyPlainText', () => {
  it('is the title, the byline, then each page with a line between', () => {
    expect(storyPlainText({ story, month: 10, babyName: 'Mira' })).toBe(
      'Cruising\nMonth 10 · Mira\n\nStanding was good.\n\nSoon, little cruiser, soon.',
    );
  });
});

describe('storyFileName', () => {
  it('is safe for any phone', () => {
    expect(storyFileName({ story, month: 10 }, 'png')).toBe('cruising-month-10.png');
    expect(storyFileName({ story: { title: 'Rolls & giggles!' } })).toBe('rolls-giggles');
    expect(storyFileName({ story: { title: 'चाँद की सैर' }, month: 3 }, 'mp3')).toMatch(/-month-3\.mp3$/);
    expect(storyFileName({ story: { title: '///' } }, 'pdf')).toBe('story.pdf');
  });
});

describe('storyPrintHtml', () => {
  it('escapes everything a parent typed', () => {
    const html = storyPrintHtml({
      story: { title: '<b>Hi</b>', pages: [{ text: 'A "quote" & <script>alert(1)</script>' }] },
      month: 2,
      babyName: '<i>Mira</i>',
      photoUrl: 'https://x.test/p.jpg?a=1&b="2"',
    });
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<b>Hi</b>');
    expect(html).toContain('&lt;b&gt;Hi&lt;/b&gt;');
    expect(html).toContain('src="https://x.test/p.jpg?a=1&amp;b=&quot;2&quot;"');
    expect(html).toContain('Month 2 · &lt;i&gt;Mira&lt;/i&gt;');
  });

  it('has no picture without a photo, and reads right to left in Arabic', () => {
    const html = storyPrintHtml({ story, language: 'ar' });
    expect(html).not.toContain('<img');
    expect(html).toContain('dir="rtl"');
    expect(html.match(/class="page"/g)).toHaveLength(2);
  });
});

describe('wrapLines', () => {
  const measure = (text) => text.length;

  it('fills each line without going over', () => {
    expect(wrapLines('one two three four', 9, measure)).toEqual(['one two', 'three', 'four']);
  });

  it('cuts a word longer than a line', () => {
    expect(wrapLines('abcdefghij kl', 4, measure)).toEqual(['abcd', 'efgh', 'ij', 'kl']);
  });

  it('has no lines for no words', () => {
    expect(wrapLines('   ', 10, measure)).toEqual([]);
  });
});
