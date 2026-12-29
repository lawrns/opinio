/**
 * Blog post loader: frontmatter contract, slug/date resolution and the
 * ordering the index shows.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import matter from 'gray-matter';
import { describe, it, expect, afterAll } from 'vitest';
import { getAllPosts, getPostBySlug, parsePostFile } from './posts';

const CONTENT_DIR = path.join(process.cwd(), 'content', 'blog');

describe('CONTENT-003 FAQ closing sections', () => {
  it.each([
    {
      slug: 'demostrar-confiabilidad-negocio-mas-alla-estrellas',
      answer: 'La plataforma distingue la propuesta del comercio de la resolución confirmada por el comprador.',
      cta: 'Para revisar estas piezas en el producto, consulta [reseñas y reputación para negocios](https://opinio.mx/resenas-y-reputacion) y comparte solo lo que tu perfil permite comprobar.',
    },
    {
      slug: 'responder-resena-negativa-mostrar-resolucion',
      answer: 'No se publica esa garantía. La plataforma permite mostrar evidencia y seguimiento; un perfil no garantiza el resultado de una compra.',
      cta: 'Puedes revisar la gestión del perfil y los casos en [reseñas y reputación de Opinio](https://opinio.mx/resenas-y-reputacion).',
    },
  ])('keeps the unchanged CTA outside the final FAQ in $slug', ({ slug, answer, cta }) => {
    const post = getPostBySlug(slug)!;
    expect(post.faqs).toHaveLength(4);
    expect(post.faqs.at(-1)!.a).toBe(answer);
    expect(post.afterFaqMarkdown).toBe('');
    expect(post.markdown.endsWith(cta)).toBe(true);
    const raw = fs.readFileSync(path.join(CONTENT_DIR, slug + '.md'), 'utf8');
    expect(raw.indexOf(cta)).toBeLessThan(raw.indexOf('## Preguntas frecuentes'));
    expect(matter(raw).data.status).toBe('published');
  });
});

describe('CONTENT-004 published guides', () => {
  it.each([
    'elegir-software-resenas-mexico-que-revisar',
    'facilitar-opiniones-clientes-local-formulario-publico',
  ])('publishes %s with the CTA above four FAQs', (slug) => {
    const post = getPostBySlug(slug)!;
    expect(post.faqs).toHaveLength(4);
    expect(post.afterFaqMarkdown).toBe('');
    const raw = fs.readFileSync(path.join(CONTENT_DIR, slug + '.md'), 'utf8');
    expect(matter(raw).data.status).toBe('published');
    expect(raw.indexOf('## Siguiente paso')).toBeLessThan(raw.indexOf('## Preguntas frecuentes'));
    expect(getAllPosts().map((p) => p.slug)).toContain(slug);
  });
});

describe('the published article', () => {
  it('resolves title, slug, description and date from the draft frontmatter', () => {
    const post = getPostBySlug('como-pedir-resenas-por-whatsapp-mexico');
    expect(post).not.toBeNull();
    expect(post!.title).toBe('¿Cómo pido reseñas por WhatsApp a mis clientes en México?');
    expect(post!.description).toMatch(/^Pide reseñas por WhatsApp a tus clientes en México/);
    expect(post!.date).toBe('2026-10-15');
  });

  it('strips frontmatter, the repeated h1 and the FAQ section from the body', () => {
    const post = getPostBySlug('como-pedir-resenas-por-whatsapp-mexico')!;
    expect(post.markdown.startsWith('En [Opinio]')).toBe(true);
    expect(post.markdown).not.toContain('meta_description');
    expect(post.markdown).not.toMatch(/^# /);
    expect(post.markdown).not.toContain('Preguntas frecuentes');
  });

  it('carries the four FAQ pairs', () => {
    const post = getPostBySlug('como-pedir-resenas-por-whatsapp-mexico')!;
    expect(post.faqs).toHaveLength(4);
  });

  it('lists the post in the index', () => {
    const posts = getAllPosts();
    expect(posts.map((p) => p.slug)).toContain('como-pedir-resenas-por-whatsapp-mexico');
    expect(posts.find((post) => post.slug === 'como-pedir-resenas-por-whatsapp-mexico')!.date).toBe('2026-10-15');
  });

  it('returns null for an unknown slug', () => {
    expect(getPostBySlug('no-existe')).toBeNull();
  });
});

describe('frontmatter contract', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'opinio-blog-'));
  afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }));

  const write = (name: string, frontmatter: string, body = 'Contenido.') =>
    fs.writeFileSync(path.join(tmp, name), `---\n${frontmatter}\n---\n\n${body}\n`);

  it('defaults the slug to the file name and the date to `checked`', () => {
    write('mi-articulo.md', 'title: "Título"\nmeta_description: "Descripción"\nchecked: "2026-01-02"');
    const post = getPostBySlug('mi-articulo', tmp);
    expect(post).not.toBeNull();
    expect(post!.slug).toBe('mi-articulo');
    expect(post!.date).toBe('2026-01-02');
  });

  it('accepts an explicit slug and date', () => {
    write('otro.md', 'title: "Título"\nmeta_description: "Descripción"\ndate: "2026-03-04"\nslug: "slug-explicito"');
    expect(getPostBySlug('slug-explicito', tmp)!.date).toBe('2026-03-04');
  });

  it('sorts newest first', () => {
    write('viejo.md', 'title: "Viejo"\nmeta_description: "D"\ndate: "2025-01-01"');
    write('nuevo.md', 'title: "Nuevo"\nmeta_description: "D"\ndate: "2026-06-01"');
    const slugs = getAllPosts(tmp).map((p) => p.slug);
    expect(slugs.indexOf('nuevo')).toBeLessThan(slugs.indexOf('viejo'));
  });

  it('ignores README.md', () => {
    write('README.md', 'title: "Doc"\nmeta_description: "D"\ndate: "2026-01-01"');
    expect(getAllPosts(tmp).map((p) => p.slug)).not.toContain('README');
  });

  it('fails with the file name when the title is missing', () => {
    expect(() =>
      parsePostFile('roto.md', '---\nmeta_description: "D"\ndate: "2026-01-01"\n---\n\nTexto.'),
    ).toThrow(/content\/blog\/roto\.md: frontmatter is missing a title/);
  });

  it('fails when the date is missing or malformed', () => {
    expect(() =>
      parsePostFile('sin-fecha.md', '---\ntitle: "T"\nmeta_description: "D"\n---\n\nTexto.'),
    ).toThrow(/missing a date/);
    expect(() =>
      parsePostFile('mala-fecha.md', '---\ntitle: "T"\nmeta_description: "D"\ndate: "ayer"\n---\n\nTexto.'),
    ).toThrow(/must be YYYY-MM-DD/);
  });

  it('fails when the slug is not a valid path segment', () => {
    expect(() =>
      parsePostFile('slug-raro.md', '---\ntitle: "T"\nmeta_description: "D"\ndate: "2026-01-01"\nslug: "Con Mayúsculas"\n---\n\nTexto.'),
    ).toThrow(/must be lowercase words separated by dashes/);
  });

  it('reads the real content folder', () => {
    expect(fs.existsSync(CONTENT_DIR)).toBe(true);
  });
});
