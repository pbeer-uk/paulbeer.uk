export type AboutSegment =
  | string
  | {
      label: string;
      href: string;
      rel?: string;
    };

export interface AboutSection {
  heading: string;
  paragraphs: readonly (readonly AboutSegment[])[];
}

export const ABOUT_PAGE = {
  title: 'About',
  description:
    'Paul Beer is a UK-based Head of Technical SEO and MarTech sharing notes on side projects, AI experiments and search.',
  lead: "I'm Paul - I work on the technical side of search and the web, based in the UK. I use this site for side projects, AI experiments and notes on what I've built and tested.",
  sections: [
    {
      heading: 'Background',
      paragraphs: [
        [
          'I began building websites and bespoke web applications in 2003. Over time my work moved into digital marketing, analytics, experimentation and SEO, which turned out to be a useful combination. Understanding how sites are built makes technical search problems much easier to diagnose and fix.',
        ],
        [
          "Today I lead technical SEO and MarTech across large-scale websites, working closely with product and engineering teams. A growing part of that work is figuring out where AI and agentic workflows save time or improve quality, and where they don't.",
        ],
      ],
    },
    {
      heading: 'Side projects and experiments',
      paragraphs: [
        [
          "I build small projects to test AI tools and ideas I'm curious about, whether they're related to search or just for fun. So far that's included recreating a ",
          { label: 'classic Amiga biplane game', href: '/lab/biplanes/' },
          ", with a steady stream of feature requests from my son, alongside a few smaller web and SEO tools I've built for my own use.",
        ],
        [
          'Away from screens, I do a lot of my thinking with pen and paper (which has taken me further down a pens-and-ink rabbit hole than I originally planned), usually alongside a decent coffee.',
        ],
      ],
    },
    {
      heading: 'About this site',
      paragraphs: [
        [
          'This site is built with Astro, vanilla CSS and Cloudflare Workers, with a simple, stripped-back layout. I wrote up how it was built and what came up along the way in ',
          { label: 'Building a website with AI', href: '/notes/building-a-website-with-ai/' },
          '.',
        ],
        [
          "I'm always happy to compare notes on technical SEO, MarTech, experimentation or how AI is changing the web. You can find me on ",
          {
            label: 'LinkedIn',
            href: 'https://www.linkedin.com/in/paul-beer-uk/',
            rel: 'me noopener noreferrer',
          },
          '.',
        ],
      ],
    },
  ] satisfies readonly AboutSection[],
} as const;
