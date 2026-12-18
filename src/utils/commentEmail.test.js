import { describe, expect, it } from 'vitest';
import { buildCommentEmail, escapeHtml, firstName, recipientsFor } from '../../supabase/functions/_shared/commentEmail.js';

describe('recipientsFor', () => {
  it('tells the person replied to, then the post writer', () => {
    expect(recipientsFor({ authorId: 'a', parentAuthorId: 'b', postAuthorId: 'c' })).toEqual([
      { userId: 'b', reason: 'reply' },
      { userId: 'c', reason: 'post' },
    ]);
  });

  it('never mails the writer, and mails each person once', () => {
    expect(recipientsFor({ authorId: 'a', parentAuthorId: 'a', postAuthorId: 'a' })).toEqual([]);
    expect(recipientsFor({ authorId: 'a', parentAuthorId: 'b', postAuthorId: 'b' })).toEqual([
      { userId: 'b', reason: 'reply' },
    ]);
  });

  it('a comment (not a reply) tells only the post writer', () => {
    expect(recipientsFor({ authorId: 'a', parentAuthorId: null, postAuthorId: 'c' })).toEqual([
      { userId: 'c', reason: 'post' },
    ]);
    expect(recipientsFor({ authorId: 'a', postAuthorId: null })).toEqual([]);
  });
});

describe('buildCommentEmail', () => {
  const base = {
    writerName: 'Priya Sharma',
    recipientName: 'Ana Lopez',
    postTitle: 'Baby Teething — What Worked for Us',
    commentText: 'Frozen washcloth <b>works</b> for us too!',
    postUrl: 'https://yarntrails.com/community/feed/teething#comments',
    offUrl: 'https://yarntrails.com/newsletter/unsubscribe?type=replies&token=t',
    year: 2026,
  };

  it('says who replied, quotes both sides, and links to the post', () => {
    const mail = buildCommentEmail({ ...base, reason: 'reply', repliedToText: 'What helped you?' });
    expect(mail.subject).toBe('Priya replied to your comment on “Baby Teething — What Worked for Us”');
    expect(mail.html).toContain('Hi Ana,');
    expect(mail.html).toContain('You wrote: What helped you?');
    expect(mail.html).toContain(base.postUrl);
    expect(mail.text).toContain(`Reply on Yarn Trails: ${base.postUrl}`);
    expect(mail.text).toContain(`Stop these emails: ${base.offUrl}`);
    expect(mail.headers['List-Unsubscribe']).toBe(`<${base.offUrl}>`);
  });

  it('a comment on your post reads differently', () => {
    const mail = buildCommentEmail({ ...base, reason: 'post' });
    expect(mail.subject).toBe('Priya commented on your post “Baby Teething — What Worked for Us”');
    expect(mail.html).not.toContain('You wrote:');
  });

  it('never lets comment text become markup', () => {
    const mail = buildCommentEmail({ ...base, reason: 'post' });
    expect(mail.html).not.toContain('<b>works</b>');
    expect(mail.html).toContain('&lt;b&gt;works&lt;/b&gt;');
  });

  it('copes with no names', () => {
    const mail = buildCommentEmail({ ...base, writerName: '', recipientName: null, reason: 'post' });
    expect(mail.subject.startsWith('A parent commented')).toBe(true);
    expect(mail.text.startsWith('Hi,')).toBe(true);
  });
});

describe('helpers', () => {
  it('escapes and shortens names', () => {
    expect(escapeHtml(`<a href="x">'</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&#39;&lt;/a&gt;');
    expect(firstName('  Meera  K ')).toBe('Meera');
    expect(firstName('')).toBe('A parent');
  });
});
