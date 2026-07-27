// Display metadata for the 3 templates, shared by the landing page, the
// dashboard, and the public /try pages so the copy only lives in one place.
// (The actual questions/template_body live in the database — this is just
// what's needed to render a template card before a template is opened.)

import { LucideIcon, MailWarning, Scale, Stamp } from 'lucide-react'

export interface TemplateCard {
  id: string
  title: string
  category: string
  icon: LucideIcon
  description: string
}

export const TEMPLATE_CARDS: TemplateCard[] = [
  {
    id: 'civil-complaint',
    title: 'Civil Complaint',
    category: 'Litigation',
    icon: Scale,
    description:
      'File a formal complaint before a state trial court for civil disputes such as unpaid debts or breach of contract.',
  },
  {
    id: 'demand-letter',
    title: 'Demand Letter',
    category: 'Pre-Litigation',
    icon: MailWarning,
    description:
      'Send a formal written demand to a person or business requiring them to fulfill an obligation before you escalate to court.',
  },
  {
    id: 'affidavit',
    title: 'Affidavit',
    category: 'Sworn Statement',
    icon: Stamp,
    description:
      'Create a sworn written statement of facts that can be used as evidence or to support a legal proceeding.',
  },
]
