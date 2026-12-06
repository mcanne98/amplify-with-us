/**
 * About Us content. The founder's message is editable here and must be confirmed by the
 * founder before public launch (see docs/CONTENT_GUIDE.md and the launch checklist).
 */
import { site } from './site';

export const founderMessage = {
  approvedForPublication: true, // approved by the founder, December 6, 2026
  heading: 'Progress begins with possibility.',
  paragraphs: [
    'I believe the greatest opportunities in technology are not defined by the technology itself, but by what it enables people and businesses to achieve.',
    'Amplify Intelligence was created to bring strategic thinking, technology expertise and human development together with a common purpose — helping others move forward with confidence.',
    'Whether you are navigating change, exploring new opportunities or investing in your own growth, we look forward to being part of your journey.',
  ],
  name: site.founder,
  title: 'Founder, Amplify Intelligence',
  /** Set to an approved image path (e.g. /images/founder.webp) only when a photograph is supplied. */
  photo: null as string | null,
};

export const story = {
  heading: 'Built on experience. Inspired by possibility.',
  paragraphs: [
    'Amplify Intelligence was born from a belief that businesses and people have extraordinary potential when equipped with the right direction, technology and knowledge.',
    'Through experience in technology, leadership and business transformation, one observation became increasingly clear: technology alone does not create meaningful change.',
    'It is the combination of thoughtful leadership, purposeful innovation and empowered people that turns possibilities into progress.',
    'As technology continues to evolve, businesses face new opportunities alongside increasing complexity.',
    'We saw an opportunity to help organizations navigate that complexity, make confident decisions and embrace transformation with purpose.',
    'That opportunity became Amplify Intelligence.',
  ],
};

export const purpose = [
  { title: 'Our Purpose', text: 'To amplify the potential of people and organizations through intelligence, technology and purposeful transformation.' },
  { title: 'Our Vision', text: 'A future where businesses and people confidently embrace technology, continuously evolve and realize their full potential.' },
  {
    title: 'Our Mission',
    text: 'To help organizations navigate complexity, enable meaningful transformation and develop lasting capabilities through strategic advisory, intelligent technology and accessible learning.',
  },
];

export const values = [
  { title: 'Purpose', text: 'Every initiative begins with a meaningful objective.' },
  { title: 'Integrity', text: 'Independent, transparent and trusted guidance.' },
  { title: 'Human Potential', text: 'Technology should amplify what people can achieve.' },
  { title: 'Intelligence', text: 'Combining knowledge, experience and technology to make better decisions.' },
  { title: 'Innovation', text: 'Embracing change with curiosity and confidence.' },
  { title: 'Impact', text: 'Focusing on meaningful and measurable outcomes.' },
];
