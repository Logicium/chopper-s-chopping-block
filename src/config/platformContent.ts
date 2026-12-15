/**
 * Bridges the platform's content record to this template's config.
 *
 * The signup wizard and the owner dashboard keep a trade site's services and
 * figures as flat lists and its dispatch line as three top-level fields. This
 * template reads them grouped (services.categories, capabilities.items,
 * dispatch). Both the prerender and the browser run the two steps here around
 * the overlay, so the built pages and the live page agree. No browser
 * dependency: the prerender imports this under Node.
 */
import { formatPhone } from '@apotome/archetype-shared/platform/phone'
import { QUOTE_CTA, type Capability, type KeystoneSiteConfig, type ServiceItem } from './site.config'

type Rec = Record<string, unknown>

const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
/** The wizard takes a phone as typed; ten bare digits read better grouped. */
const phone = (v: unknown) => (/^\d{10}$/.test(text(v)) ? formatPhone(`+1${text(v)}`) : text(v))
const rows = (v: unknown) => (Array.isArray(v) ? (v as unknown[]).filter((r): r is Rec => !!r && typeof r === 'object') : [])

/**
 * Before the overlay: drop the demo shop's own facts, which the platform
 * record never carries. An owner who has not filled a part in then shows
 * nothing there, not another shop's hours, jobs, phone line or headline.
 */
export function clearDemoFacts(cfg: KeystoneSiteConfig): void {
  cfg.hours = []
  cfg.dispatch = { phone: '', emergency: false, serviceArea: '' }
  cfg.services = { categories: [], quoteCta: QUOTE_CTA }
  cfg.capabilities = { items: [] }
  cfg.projects = { items: [] }
  const s = cfg.sections
  s.hero.title = ''
  s.hours.note = ''
  s.servicesPage.subtitle = ''
  s.projectsPage.subtitle = ''
  s.contactPage.subtitle = ''
  s.contactPage.hoursNote = ''
}

/** After the overlay: regroup whatever arrived in the platform's flat shape. */
export function adoptPlatformContent(cfg: KeystoneSiteConfig): void {
  const raw = cfg as unknown as Rec
  if (Array.isArray(raw.services)) {
    const items: ServiceItem[] = rows(raw.services).filter((r) => text(r.name)).map((r) => ({ name: text(r.name), description: text(r.description) || undefined, price: text(r.price) }))
    cfg.services = { categories: items.length ? [{ name: '', items }] : [], quoteCta: QUOTE_CTA }
  }
  if (Array.isArray(raw.capabilities)) {
    const items: Capability[] = rows(raw.capabilities).filter((r) => text(r.label) && text(r.value)).map((r) => ({ label: text(r.label), value: text(r.value), detail: text(r.detail) || undefined }))
    cfg.capabilities = { items }
  }
  cfg.contact.phone = phone(cfg.contact.phone)
  // the wizard sends blank review rows with only a source filled in
  cfg.testimonials = cfg.testimonials.filter((t) => text(t.quote))
  cfg.dispatch = { phone: phone(raw.dispatchPhone) || cfg.contact.phone, emergency: raw.emergencyAvailable === true, serviceArea: text(raw.serviceArea) }
}
