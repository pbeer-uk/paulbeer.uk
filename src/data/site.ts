export interface NavItem {
  label: string;
  href: string;
}

export interface SocialLink {
  label: string;
  href: string;
  handle: string;
}

export const SITE = {
  name: 'Paul Beer',
  wordmark: 'paulbeer',
  domain: 'paulbeer.uk',
  url: 'https://paulbeer.uk',
  locale: 'en-GB',
  ogLocale: 'en_GB',
  holdingMode: false,
  title: 'Paul Beer',
  description:
    'Notes and experiments with AI and the web - side projects, search experiments and what I learnt along the way.',
  author: {
    name: 'Paul Beer',
    role: 'Head of Technical SEO & MarTech',
    location: 'United Kingdom',
    bio: 'Notes and experiments on AI, search and the web.',
    knowsAbout: [
      'Technical SEO',
      'MarTech',
      'Search Engineering',
      'Artificial Intelligence',
      'Web Architecture',
    ],
  },
  ogImage: '/og-default.png',
  ogImageAlt: 'Paul Beer - paulbeer.uk',
} as const;

export const NAV_ITEMS: readonly NavItem[] = [
  { label: 'About', href: '/about/' },
  // Re-enable Lab once Lab projects are published:
  // { label: 'Lab', href: '/lab/' },
  { label: 'Notes', href: '/notes/' },
] as const;

export const SOCIAL_LINKS: readonly SocialLink[] = [
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/in/paul-beer-uk/',
    handle: 'paul-beer-uk',
  },
  // Re-enable GitHub once Lab projects are published:
  // {
  //   label: 'GitHub',
  //   href: 'https://github.com/pbeer-uk',
  //   handle: 'pbeer-uk',
  // },
] as const;
