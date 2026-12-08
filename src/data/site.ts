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
  holdingMode: true,
  title: 'Paul Beer',
  description: 'Working notes and experiments on search, technology, and AI.',
  author: {
    name: 'Paul Beer',
    role: 'Head of Technical SEO & MarTech',
    location: 'United Kingdom',
    bio: 'Working notes and experiments on search, technology, and AI.',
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
  { label: 'Lab', href: '/lab/' },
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
