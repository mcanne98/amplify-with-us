/**
 * The definitive service architecture: three offerings, eight supporting capabilities.
 * Source: explore-our-services.html and the approved website brief. Do not add a
 * fourth offering or extra capabilities without approval.
 */
import { ADVISE_INTERESTS, EMPOWER_INTERESTS, TRANSFORM_INTERESTS, type FormId } from '../../shared/forms';
import { emails } from './site';

export interface ExpertiseArea {
  title: string;
  description: string;
  capabilities: string[];
}

export interface Offering {
  id: 'advise' | 'transform' | 'empower';
  number: string;
  label: string;
  slug: string;
  title: string;
  tagline: string;
  intro: string;
  /** Short capability names shown on cards (the eight supporting capabilities). */
  capabilities: string[];
  overview: string[];
  areas: ExpertiseArea[];
  outcomesHeading: string;
  outcomesNote: string;
  outcomes: string[];
  journey: { statement: string; summary: string };
  contact: {
    heading: string;
    supporting?: string;
    body: string;
    email: string;
    formId: FormId;
    options: readonly string[];
    optionsLabel: string;
    button: string;
  };
  seo: { title: string; description: string; serviceType: string };
}

export const offerings: Offering[] = [
  {
    id: 'advise',
    number: '01',
    label: 'ADVISE',
    slug: '/services/advise',
    title: 'Strategic Advisory & Leadership',
    tagline: 'Clarity in direction. Confidence in decisions.',
    intro: 'Helping business leaders navigate complexity, establish strategic direction and make confident decisions.',
    capabilities: ['Strategy', 'Leadership', 'Advisory'],
    overview: [
      'We partner with small and medium-sized organizations to bridge the gap between business ambition and strategic execution.',
      "We bring executive-level expertise, independent perspective and practical guidance tailored to each organization's needs.",
    ],
    areas: [
      {
        title: 'Strategy',
        description: 'Helping organizations establish a clear direction and align business ambitions with strategic priorities.',
        capabilities: ['Business strategy', 'Technology strategy', 'Strategic roadmaps', 'Organizational assessments', 'Growth planning', 'Investment prioritization'],
      },
      {
        title: 'Leadership',
        description: 'Providing executive-level guidance and leadership capabilities to support business growth and transformation.',
        capabilities: ['Fractional CIO leadership', 'Fractional CTO leadership', 'Executive guidance', 'Leadership mentoring', 'Transformation oversight'],
      },
      {
        title: 'Advisory',
        description: 'Providing independent and practical guidance for complex business and technology decisions.',
        capabilities: ['Independent technology advisory', 'Vendor selection', 'Business case development', 'Technology governance', 'Risk management'],
      },
    ],
    outcomesHeading: 'Business outcomes',
    outcomesNote: 'The outcomes our advisory engagements are designed to support.',
    outcomes: [
      'Clear strategic direction and actionable priorities.',
      'Confident, informed business decisions.',
      'Stronger leadership capabilities.',
      'Better alignment between business and technology investments.',
      'Reduced risk and sustainable growth.',
    ],
    journey: { statement: 'We define the direction.', summary: 'Strategy, leadership and advisory.' },
    contact: {
      heading: "Let's talk strategy.",
      supporting: 'Move forward with clarity and confidence.',
      body: 'Whether you are establishing a strategic roadmap, navigating a complex technology decision or looking for executive leadership support, we would welcome the opportunity to understand your needs.',
      email: emails.advisory,
      formId: 'advise',
      options: ADVISE_INTERESTS,
      optionsLabel: 'Area of interest',
      button: "Let's Talk Strategy",
    },
    seo: {
      title: 'Strategic Advisory & Leadership | Amplify Intelligence',
      description:
        'Strategic business advisory, technology strategy and fractional CIO and CTO leadership that help small and medium-sized businesses set direction and decide with confidence.',
      serviceType: 'Strategic business advisory and fractional technology leadership',
    },
  },
  {
    id: 'transform',
    number: '02',
    label: 'TRANSFORM',
    slug: '/services/transform',
    title: 'Technology & Intelligent Transformation',
    tagline: 'Purposeful innovation. Measurable impact.',
    intro: 'Transforming how businesses operate, innovate and grow through purposeful technology and intelligent solutions.',
    capabilities: ['Technology', 'Digital Transformation', 'Intelligence & Automation'],
    overview: [
      'We help organizations harness the right technologies to simplify operations, strengthen capabilities and create competitive advantages.',
      'Our approach is business-first, ensuring every technology initiative serves a meaningful organizational objective.',
    ],
    areas: [
      {
        title: 'Technology',
        description: 'Helping organizations establish modern, connected and scalable technology foundations.',
        capabilities: ['Technology modernization', 'Solution architecture', 'Cloud strategy', 'Systems integration', 'Technology ecosystem optimization'],
      },
      {
        title: 'Digital Transformation',
        description: 'Helping organizations rethink how they operate, collaborate and deliver value in an increasingly digital world.',
        capabilities: ['Business process redesign', 'Digital workplace transformation', 'Operating model optimization', 'Transformation execution'],
      },
      {
        title: 'Intelligence & Automation',
        description:
          'Helping organizations explore and harness intelligent technologies to improve decision-making, simplify workflows and unlock new opportunities.',
        capabilities: [
          'Artificial intelligence adoption',
          'Emerging technologies',
          'Data and business intelligence',
          'Intelligent agents',
          'Workflow automation',
          'Responsible technology governance',
        ],
      },
    ],
    outcomesHeading: 'Business outcomes',
    outcomesNote: 'The outcomes our transformation engagements are designed to support.',
    outcomes: [
      'Increased productivity and operational efficiency.',
      'Reduced manual effort and operating costs.',
      'Stronger data-driven decision-making.',
      'Connected, scalable technology ecosystems.',
      'Improved customer and employee experiences.',
      'Sustainable competitive advantages.',
    ],
    journey: { statement: 'We enable the transformation.', summary: 'Technology, digital transformation, intelligence and automation.' },
    contact: {
      heading: "Let's explore your transformation.",
      supporting: 'Turn technological possibility into business reality.',
      body: 'Discover how purposeful technology, intelligent solutions and practical transformation strategies can unlock new possibilities for your business.',
      email: emails.consulting,
      formId: 'transform',
      options: TRANSFORM_INTERESTS,
      optionsLabel: 'Area of interest',
      button: "Let's Explore Your Transformation",
    },
    seo: {
      title: 'Technology & Intelligent Transformation | Amplify Intelligence',
      description:
        'Technology consulting, digital transformation, technology modernization, artificial intelligence adoption and intelligent automation, all grounded in business objectives.',
      serviceType: 'Technology consulting and digital transformation',
    },
  },
  {
    id: 'empower',
    number: '03',
    label: 'EMPOWER',
    slug: '/services/empower',
    title: 'Academy & Enablement',
    tagline: 'Knowledge into capability. Capability into progress.',
    intro: 'Empowering individuals and organizations with the knowledge, skills and confidence to thrive in an evolving world.',
    capabilities: ['Academy', 'Enablement'],
    overview: [
      'Meaningful transformation begins with people.',
      'Our Academy bridges the gap between technological advancement and human capability through accessible, practical and structured digital learning experiences.',
      'We believe learning should go beyond understanding concepts. It should empower people to apply knowledge, improve performance and unlock their potential.',
    ],
    areas: [
      {
        title: 'Academy',
        description: 'Providing accessible and structured digital learning opportunities that support professional and personal development.',
        capabilities: [
          'Self-paced digital learning modules',
          'Structured learning pathways',
          'Technology literacy',
          'Artificial intelligence education',
          'Professional development content',
        ],
      },
      {
        title: 'Enablement',
        description: 'Helping individuals, leaders and organizations develop practical capabilities that can be applied in their everyday work.',
        capabilities: ['Role-based upskilling', 'Leadership education', 'Workforce learning pathways', 'Practical application', 'Organizational learning programs'],
      },
    ],
    outcomesHeading: 'Learning outcomes',
    outcomesNote: 'The outcomes our learning and enablement programs are designed to support.',
    outcomes: [
      'Increased technology literacy and confidence.',
      'Practical, applicable professional skills.',
      'Improved individual and organizational productivity.',
      'Greater workforce adaptability.',
      'Continuous professional development.',
      'Future-ready individuals and organizations.',
    ],
    journey: { statement: 'We develop the capability.', summary: 'Academy, learning and enablement.' },
    contact: {
      heading: "Let's unlock your potential.",
      body: 'Whether you are investing in your own professional development or building the capabilities of your organization, we would love to understand your learning objectives.',
      email: emails.academy,
      formId: 'empower',
      options: EMPOWER_INTERESTS,
      optionsLabel: 'Area of interest',
      button: 'Start Your Learning Journey',
    },
    seo: {
      title: 'Academy & Enablement | Amplify Intelligence',
      description:
        'Professional technology education, leadership development and workforce enablement that turn knowledge into practical capability for individuals and organizations.',
      serviceType: 'Professional technology education and workforce enablement',
    },
  },
];

/** Card copy used on the homepage and services overview. */
export const offeringCards: Record<Offering['id'], { summary: string; button: string }> = {
  advise: {
    summary: 'Helping business leaders navigate complexity, establish strategic direction and make confident decisions.',
    button: 'Explore Advise',
  },
  transform: {
    summary: 'Transforming how businesses operate, innovate and grow through purposeful technology and intelligent solutions.',
    button: 'Explore Transform',
  },
  empower: {
    summary: 'Empowering individuals and organizations with the knowledge, skills and confidence to thrive in an evolving world.',
    button: 'Explore Empower',
  },
};

export const getOffering = (id: Offering['id']): Offering => {
  const o = offerings.find((x) => x.id === id);
  if (!o) throw new Error(`Unknown offering ${id}`);
  return o;
};
