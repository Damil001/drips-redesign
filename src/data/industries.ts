// "Healthcare payers" is the panel designed in Figma. The other four reuse its layout;
// their copy and photo choices are placeholders to confirm with Drips before launch.
export type Industry = {
  id: string;
  tab: string;
  title: [string, string];
  body: string;
  benefits: string[];
  photo: string;
  bubble: { text: string; meta: string };
  badge: string;
  href: string;
  placeholder?: boolean;
};

export const industries: Industry[] = [
  {
    id: 'payers',
    tab: 'Healthcare payers',
    title: ['Meet members', 'where they are.'],
    body: 'Payers and brokers use Drips to increase enrollment and retention, boost member participation, and help improve health outcomes.',
    benefits: ['Engage hard-to-reach populations', 'Make complex outreach goals simple', 'Best-in-class compliance'],
    photo: '/assets/industry-photo-member.png',
    bubble: { text: 'Hi Robert, open enrollment ends soon. Reply 1 to review your plan options.', meta: 'Delivered · 11:20 AM' },
    badge: 'Open enrollment campaign',
    href: '#',
  },
  {
    id: 'providers',
    tab: 'Healthcare providers',
    title: ['Fill schedules,', 'close care gaps.'],
    body: 'Health systems and clinics use Drips to confirm appointments, book screenings and bring patients back for the care they need.',
    benefits: ['Cut no-shows with two-way reminders', 'Book screenings by text', 'HIPAA-compliant by default'],
    photo: '/assets/why-outcomes-photo.png',
    bubble: { text: 'Hi Maria, you are due for your annual screening. Reply BOOK to pick a time.', meta: 'Delivered · 9:05 AM' },
    badge: 'Screening campaign',
    href: '#',
    placeholder: true,
  },
  {
    id: 'insurance',
    tab: 'Insurance',
    title: ['Turn quotes', 'into policies.'],
    body: 'Carriers and agencies use Drips to follow up on quotes, renew policies and keep policyholders informed through every claim.',
    benefits: ['Re-engage open quotes', 'Lift renewal rates', 'TCPA-compliant consent built in'],
    photo: '/assets/res-medicaid-photo.png',
    bubble: { text: 'Hi James, your policy renews next week. Reply YES to keep your current coverage.', meta: 'Delivered · 2:40 PM' },
    badge: 'Renewal campaign',
    href: '#',
    placeholder: true,
  },
  {
    id: 'finance',
    tab: 'Finance',
    title: ['Conversations', 'that get paid.'],
    body: 'Lenders and banks use Drips to complete applications, collect documents and resolve past-due balances with a respectful text.',
    benefits: ['Finish more applications', 'Recover balances without calls', 'Compliant with FDCPA and Reg F'],
    photo: '/assets/res-star-photo.png',
    bubble: { text: 'Hi Sarah, one document left to finish your application. Reply 1 for the upload link.', meta: 'Delivered · 4:15 PM' },
    badge: 'Application campaign',
    href: '#',
    placeholder: true,
  },
  {
    id: 'higher-ed',
    tab: 'Higher education',
    title: ['From inquiry', 'to enrolled.'],
    body: 'Colleges and universities use Drips to move prospective students from first inquiry through application, aid and enrollment.',
    benefits: ['Answer questions in real time', 'Hit enrollment deadlines', 'Reach students where they reply'],
    photo: '/assets/res-tcpa-photo.png',
    bubble: { text: 'Hi Aisha, your application is almost done. Want help with the financial aid step?', meta: 'Delivered · 10:30 AM' },
    badge: 'Enrollment campaign',
    href: '#',
    placeholder: true,
  },
];
