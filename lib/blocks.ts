// Block registry: the single source of truth for every section type a site can contain.
// Used by the editor (inspector fields), the renderer (defaults) and the validator.

export type FieldKind = 'text' | 'textarea' | 'url' | 'image' | 'select' | 'list';

export interface FieldDef {
  key: string;
  label: string;
  kind: FieldKind;
  placeholder?: string;
  options?: { value: string; label: string }[];
  // for kind === 'list'
  itemLabel?: string;
  itemFields?: FieldDef[];
  newItem?: Record<string, string>;
}

export type BlockType =
  | 'hero'
  | 'features'
  | 'stats'
  | 'text'
  | 'split'
  | 'gallery'
  | 'testimonials'
  | 'faq'
  | 'cta'
  | 'contact'
  | 'articles';

export type PropValue = string | Record<string, string>[];
export type BlockProps = Record<string, PropValue>;

export interface Block {
  id: string;
  type: BlockType;
  props: BlockProps;
}

export interface BlockDef {
  type: BlockType;
  label: string;
  description: string;
  icon: string; // lucide icon name, resolved in the editor
  defaults: BlockProps;
  fields: FieldDef[];
}

export const ICON_OPTIONS = [
  'Sparkles',
  'Zap',
  'Shield',
  'Heart',
  'Star',
  'Clock',
  'MapPin',
  'Phone',
  'Mail',
  'Check',
  'Leaf',
  'Palette',
  'Camera',
  'Coffee',
  'Briefcase',
  'Globe',
] as const;

const iconSelect = ICON_OPTIONS.map((i) => ({ value: i, label: i }));

export const BLOCKS: Record<BlockType, BlockDef> = {
  hero: {
    type: 'hero',
    label: 'Hero',
    description: 'Big headline with buttons',
    icon: 'LayoutTemplate',
    defaults: {
      eyebrow: 'Welcome',
      heading: 'A headline worth reading',
      subheading: 'Say what you do, who it is for, and why it matters, in a sentence or two.',
      primaryLabel: 'Get in touch',
      primaryHref: '#contact',
      secondaryLabel: 'Learn more',
      secondaryHref: '#',
      align: 'left',
      style: 'gradient',
      imageUrl: '',
    },
    fields: [
      { key: 'eyebrow', label: 'Eyebrow', kind: 'text' },
      { key: 'heading', label: 'Heading', kind: 'textarea' },
      { key: 'subheading', label: 'Subheading', kind: 'textarea' },
      { key: 'primaryLabel', label: 'Primary button', kind: 'text' },
      { key: 'primaryHref', label: 'Primary link', kind: 'url' },
      { key: 'secondaryLabel', label: 'Secondary button', kind: 'text' },
      { key: 'secondaryHref', label: 'Secondary link', kind: 'url' },
      {
        key: 'align',
        label: 'Alignment',
        kind: 'select',
        options: [
          { value: 'left', label: 'Left' },
          { value: 'center', label: 'Centered' },
        ],
      },
      {
        key: 'style',
        label: 'Background',
        kind: 'select',
        options: [
          { value: 'plain', label: 'Plain' },
          { value: 'gradient', label: 'Soft gradient' },
          { value: 'image', label: 'Image' },
          { value: 'banner', label: 'Banner (image shown whole)' },
        ],
      },
      { key: 'imageUrl', label: 'Background image URL', kind: 'image', placeholder: 'https://…' },
      { key: 'credit', label: 'Banner credit line (small)', kind: 'text' },
      { key: 'creditName', label: 'Banner credit name', kind: 'text' },
    ],
  },
  features: {
    type: 'features',
    label: 'Features',
    description: 'Grid of icon, title and text',
    icon: 'Grid2x2',
    defaults: {
      eyebrow: 'What we do',
      heading: 'Everything you need',
      subheading: '',
      columns: '3',
      items: [
        { icon: 'Sparkles', title: 'Made with care', text: 'Describe the first thing that sets you apart.' },
        { icon: 'Zap', title: 'Fast and reliable', text: 'Describe the second thing that sets you apart.' },
        { icon: 'Heart', title: 'Built around you', text: 'Describe the third thing that sets you apart.' },
      ],
    },
    fields: [
      { key: 'eyebrow', label: 'Eyebrow', kind: 'text' },
      { key: 'heading', label: 'Heading', kind: 'text' },
      { key: 'subheading', label: 'Subheading', kind: 'textarea' },
      {
        key: 'columns',
        label: 'Columns',
        kind: 'select',
        options: [
          { value: '2', label: '2' },
          { value: '3', label: '3' },
          { value: '4', label: '4' },
        ],
      },
      {
        key: 'items',
        label: 'Features',
        kind: 'list',
        itemLabel: 'Feature',
        newItem: { icon: 'Star', title: 'New feature', text: 'Describe it here.' },
        itemFields: [
          { key: 'icon', label: 'Icon', kind: 'select', options: iconSelect },
          { key: 'title', label: 'Title', kind: 'text' },
          { key: 'text', label: 'Text', kind: 'textarea' },
        ],
      },
    ],
  },
  stats: {
    type: 'stats',
    label: 'Numbers',
    description: 'Big numbers with labels',
    icon: 'BarChart3',
    defaults: {
      items: [
        { value: '10+', label: 'Years of experience' },
        { value: '500', label: 'Happy clients' },
        { value: '24/7', label: 'Support' },
      ],
    },
    fields: [
      {
        key: 'items',
        label: 'Numbers',
        kind: 'list',
        itemLabel: 'Number',
        newItem: { value: '100', label: 'Label' },
        itemFields: [
          { key: 'value', label: 'Value', kind: 'text' },
          { key: 'label', label: 'Label', kind: 'text' },
        ],
      },
    ],
  },
  text: {
    type: 'text',
    label: 'Text',
    description: 'A heading and paragraphs',
    icon: 'AlignLeft',
    defaults: {
      heading: 'Our story',
      body: 'Tell people who you are. Leave a blank line between paragraphs to start a new one.\n\nKeep it warm, specific and short.',
      align: 'left',
    },
    fields: [
      { key: 'heading', label: 'Heading', kind: 'text' },
      { key: 'body', label: 'Body', kind: 'textarea' },
      {
        key: 'align',
        label: 'Alignment',
        kind: 'select',
        options: [
          { value: 'left', label: 'Left' },
          { value: 'center', label: 'Centered' },
        ],
      },
    ],
  },
  split: {
    type: 'split',
    label: 'Image and text',
    description: 'Picture beside a story',
    icon: 'PanelLeft',
    defaults: {
      eyebrow: 'About',
      heading: 'The people behind it',
      body: 'Introduce yourself or your team. Add a photo by pasting an image address.',
      imageUrl: '',
      imageAlt: '',
      imageSide: 'right',
      ctaLabel: '',
      ctaHref: '',
    },
    fields: [
      { key: 'eyebrow', label: 'Eyebrow', kind: 'text' },
      { key: 'heading', label: 'Heading', kind: 'text' },
      { key: 'body', label: 'Body', kind: 'textarea' },
      { key: 'imageUrl', label: 'Image URL', kind: 'image', placeholder: 'https://…' },
      { key: 'imageAlt', label: 'Image description', kind: 'text' },
      {
        key: 'imageSide',
        label: 'Image position',
        kind: 'select',
        options: [
          { value: 'right', label: 'Right' },
          { value: 'left', label: 'Left' },
        ],
      },
      { key: 'ctaLabel', label: 'Button label', kind: 'text' },
      { key: 'ctaHref', label: 'Button link', kind: 'url' },
    ],
  },
  gallery: {
    type: 'gallery',
    label: 'Gallery',
    description: 'A grid of images',
    icon: 'Images',
    defaults: {
      heading: 'Selected work',
      columns: '3',
      items: [
        { imageUrl: '', caption: 'Project one' },
        { imageUrl: '', caption: 'Project two' },
        { imageUrl: '', caption: 'Project three' },
      ],
    },
    fields: [
      { key: 'heading', label: 'Heading', kind: 'text' },
      {
        key: 'columns',
        label: 'Columns',
        kind: 'select',
        options: [
          { value: '2', label: '2' },
          { value: '3', label: '3' },
          { value: '4', label: '4' },
        ],
      },
      {
        key: 'items',
        label: 'Images',
        kind: 'list',
        itemLabel: 'Image',
        newItem: { imageUrl: '', caption: 'New image' },
        itemFields: [
          { key: 'imageUrl', label: 'Image URL', kind: 'image', placeholder: 'https://…' },
          { key: 'caption', label: 'Caption', kind: 'text' },
        ],
      },
    ],
  },
  testimonials: {
    type: 'testimonials',
    label: 'Testimonials',
    description: 'Quotes from happy people',
    icon: 'Quote',
    defaults: {
      heading: 'Kind words',
      items: [
        { quote: 'A short, specific quote from a real customer works best.', name: 'Alex Morgan', role: 'Customer' },
        { quote: 'Add two or three so the section feels full.', name: 'Sam Rivera', role: 'Client' },
      ],
    },
    fields: [
      { key: 'heading', label: 'Heading', kind: 'text' },
      {
        key: 'items',
        label: 'Testimonials',
        kind: 'list',
        itemLabel: 'Quote',
        newItem: { quote: 'What they said.', name: 'Name', role: 'Role' },
        itemFields: [
          { key: 'quote', label: 'Quote', kind: 'textarea' },
          { key: 'name', label: 'Name', kind: 'text' },
          { key: 'role', label: 'Role', kind: 'text' },
        ],
      },
    ],
  },
  faq: {
    type: 'faq',
    label: 'FAQ',
    description: 'Questions and answers',
    icon: 'CircleHelp',
    defaults: {
      heading: 'Questions, answered',
      items: [
        { q: 'What is the first question people ask?', a: 'Answer it plainly here.' },
        { q: 'What about the second one?', a: 'And answer that one too.' },
      ],
    },
    fields: [
      { key: 'heading', label: 'Heading', kind: 'text' },
      {
        key: 'items',
        label: 'Questions',
        kind: 'list',
        itemLabel: 'Question',
        newItem: { q: 'New question?', a: 'The answer.' },
        itemFields: [
          { key: 'q', label: 'Question', kind: 'text' },
          { key: 'a', label: 'Answer', kind: 'textarea' },
        ],
      },
    ],
  },
  cta: {
    type: 'cta',
    label: 'Call to action',
    description: 'A banner with one button',
    icon: 'Megaphone',
    defaults: {
      heading: 'Ready to get started?',
      text: 'One clear next step beats five vague ones.',
      buttonLabel: 'Contact us',
      buttonHref: '#contact',
    },
    fields: [
      { key: 'heading', label: 'Heading', kind: 'text' },
      { key: 'text', label: 'Text', kind: 'textarea' },
      { key: 'buttonLabel', label: 'Button label', kind: 'text' },
      { key: 'buttonHref', label: 'Button link', kind: 'url' },
    ],
  },
  contact: {
    type: 'contact',
    label: 'Contact form',
    description: 'Collect messages from visitors',
    icon: 'Mail',
    defaults: {
      heading: 'Say hello',
      text: 'Send a message and we will get back to you.',
      email: '',
      phone: '',
      address: '',
      buttonLabel: 'Send message',
      successMessage: 'Thank you, your message is on its way.',
    },
    fields: [
      { key: 'heading', label: 'Heading', kind: 'text' },
      { key: 'text', label: 'Text', kind: 'textarea' },
      { key: 'email', label: 'Public email (optional)', kind: 'text' },
      { key: 'phone', label: 'Phone (optional)', kind: 'text' },
      { key: 'address', label: 'Address (optional)', kind: 'textarea' },
      { key: 'buttonLabel', label: 'Button label', kind: 'text' },
      { key: 'successMessage', label: 'Success message', kind: 'text' },
    ],
  },
  articles: {
    type: 'articles',
    label: 'Articles',
    description: 'Latest articles from your site',
    icon: 'Newspaper',
    defaults: {
      eyebrow: 'Latest',
      heading: 'Latest stories',
      subheading: '',
      layout: 'grid',
      count: '6',
      category: '',
      allLabel: 'See all',
    },
    fields: [
      { key: 'eyebrow', label: 'Eyebrow', kind: 'text' },
      { key: 'heading', label: 'Heading', kind: 'text' },
      { key: 'subheading', label: 'Intro', kind: 'textarea' },
      {
        key: 'layout',
        label: 'Layout',
        kind: 'select',
        options: [
          { value: 'grid', label: 'Grid of cards' },
          { value: 'featured', label: 'One big, rest small' },
          { value: 'list', label: 'Simple list' },
        ],
      },
      {
        key: 'count',
        label: 'How many',
        kind: 'select',
        options: ['3', '4', '6', '9', '12'].map((v) => ({ value: v, label: v })),
      },
      { key: 'category', label: 'Only this category (slug, optional)', kind: 'text', placeholder: 'beauty' },
    ],
  },
};

export const BLOCK_ORDER: BlockType[] = [
  'hero',
  'features',
  'stats',
  'text',
  'split',
  'gallery',
  'testimonials',
  'faq',
  'cta',
  'contact',
  'articles',
];

export function newId(): string {
  return crypto.randomUUID().replace(/-/g, '').slice(0, 12);
}

export function createBlock(type: BlockType): Block {
  const def = BLOCKS[type];
  return { id: newId(), type, props: structuredClone(def.defaults) };
}

/** Merge stored props over defaults so older content never renders with holes. */
export function resolveProps(block: Block): BlockProps {
  const def = BLOCKS[block.type];
  if (!def) return {};
  return { ...structuredClone(def.defaults), ...block.props };
}

export function str(v: PropValue | undefined, fallback = ''): string {
  return typeof v === 'string' ? v : fallback;
}

export function list(v: PropValue | undefined): Record<string, string>[] {
  return Array.isArray(v) ? v : [];
}
