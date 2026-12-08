// Company and legal pages: About us, Refer a friend, Terms, Disclaimer, Privacy, Cookies (text
// edited in Admin → Site pages), and Contact (details from Admin → Site Settings).
import { Link } from 'react-router-dom';
import { ArrowRight, Mail, Phone, MapPin, MessageCircle, HelpCircle, Ticket, Gift, ArrowUpRight, ChevronRight, Send, Instagram, Facebook, Linkedin, Youtube, Twitter } from 'lucide-react';
import SiteShell, { LEGAL } from './chrome';
import { usePoll, loadPage, useSettings, fmtMoney } from './data';
import { PageHero, Empty } from './ui';
import { renderMarkdown } from '../lib/markdown';

const LEGAL_SLUGS = { terms: 'Terms of service', disclaimer: 'Disclaimer', privacy: 'Privacy policy', cookies: 'Cookies policy' };

function TextPage({ slug, crumbs, children, align = 'center' }) {
  const { data, loading, error } = usePoll(() => loadPage(slug), 0, [slug]);
  const updated = data?.updatedAt ? new Date(data.updatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : null;
  const label = crumbs[crumbs.length - 1].label;
  return (
    <SiteShell revealKey={data?.slug}>
      <PageHero eyebrow={label} title={data?.title || (loading ? '' : label)} lead={data?.summary} cta={false} align={align} />
      <section className="pb-24">
        <div className="sx-wrap max-w-[880px]">
          {children}
          {loading && !data ? (
            <div className="space-y-3">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="sx-skel h-4" style={{ width: `${70 + (i * 13) % 30}%` }} />)}</div>
          ) : !data ? (
            <div className="sx-panel-solid"><Empty offline={!!error} title="This page is unavailable right now" text="Please try again in a moment." /></div>
          ) : (
            // renderMarkdown escapes all text first; only its own formatting becomes HTML.
            <article className="sx-prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(data.body) }} />
          )}
          {updated && <p className="text-[12.5px] sx-dim mt-10">Last updated {updated}</p>}
          {LEGAL_SLUGS[slug] && (
            <nav className="mt-12 pt-8 border-t border-dashed border-[var(--line2)] flex flex-wrap gap-2" aria-label="Legal pages">
              {LEGAL.map((l) => <Link key={l.to} to={l.to} className={`sx-chip ${l.to.endsWith(`/${slug}`) ? 'sx-chip-on' : ''}`}>{l.title}</Link>)}
            </nav>
          )}
        </div>
      </section>
    </SiteShell>
  );
}

export function LegalPage({ slug }) {
  if (!LEGAL_SLUGS[slug]) return null;
  return <TextPage slug={slug} align="left" crumbs={[{ label: 'Legal' }, { label: LEGAL_SLUGS[slug] }]} />;
}

export function AboutPage() {
  return <TextPage slug="about" crumbs={[{ label: 'Company' }, { label: 'About us' }]} />;
}

export function ReferPage() {
  const s = useSettings();
  const reward = s.referralReward;
  return (
    <TextPage slug="refer" crumbs={[{ label: 'Company' }, { label: 'Refer a friend' }]}>
      {reward > 0 && (
        <div className="sx-panel-solid p-7 mb-12 max-w-[420px] mx-auto text-center">
          <span className="sx-icon-box mx-auto"><Gift className="w-[18px] h-[18px]" /></span>
          <p className="text-[13px] sx-muted mt-5">Reward for each friend who signs up</p>
          <p className="sx-num text-[36px] mt-1">{fmtMoney(reward, s.baseCurrency || 'USD', 2)}</p>
          <p className="text-[12px] sx-dim mt-2">Shown in our base currency; paid in yours at the current rate.</p>
          <div className="flex flex-wrap justify-center gap-2 mt-6"><Link to="/signup" className="sx-btn sx-btn-primary sx-btn-sm">Get your link<ArrowRight className="w-4 h-4" /></Link><Link to="/auth" className="sx-btn sx-btn-ghost sx-btn-sm">Log in</Link></div>
        </div>
      )}
    </TextPage>
  );
}

const SOCIAL = { telegram: [Send, 'Telegram'], x: [Twitter, 'X'], instagram: [Instagram, 'Instagram'], facebook: [Facebook, 'Facebook'], linkedin: [Linkedin, 'LinkedIn'], youtube: [Youtube, 'YouTube'] };

/** One dark contact card: icon + title, a line of text and a small button. */
function ContactCard({ icon: Icon, title, text, value, href, to, action }) {
  const btn = 'inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-white/[.07] hover:bg-white/[.12] text-[14px] font-medium transition-colors';
  return (
    <div className="sx-panel-solid p-6 md:p-7 sx-reveal flex flex-col">
      <p className="flex items-center gap-3 font-medium text-[15.5px]"><Icon className="w-5 h-5 sx-muted" strokeWidth={1.6} />{title}</p>
      {text && <p className="text-[14px] sx-muted mt-3 leading-relaxed">{text}</p>}
      {value && <p className="text-[15px] mt-3 break-words whitespace-pre-line">{value}</p>}
      {(href || to) && (
        <div className="mt-6">
          {to ? <Link to={to} className={btn}>{action}<ChevronRight className="w-4 h-4" /></Link>
            : <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className={btn}>{action}<ChevronRight className="w-4 h-4" /></a>}
        </div>
      )}
    </div>
  );
}

export function ContactPage() {
  const s = useSettings();
  const loaded = Object.keys(s).length > 0;
  const cards = [
    s.supportEmail && { icon: Mail, title: 'Send us an email', text: 'Send us an email and our team will get back to you as soon as possible.', value: s.supportEmail, href: `mailto:${s.supportEmail}`, action: 'Email us' },
    { icon: HelpCircle, title: 'Help Center', text: 'Check out our frequently asked questions in our help center and find the answers you need.', to: '/help', action: 'Go to help center' },
    s.supportPhone && { icon: Phone, title: 'Call us', value: s.supportPhone, href: `tel:${s.supportPhone.replace(/[^\d+]/g, '')}`, action: 'Call' },
    s.supportWhatsapp && { icon: MessageCircle, title: 'WhatsApp', value: s.supportWhatsapp, href: `https://wa.me/${s.supportWhatsapp.replace(/[^\d]/g, '')}`, action: 'Open WhatsApp' },
    { icon: Ticket, title: 'Already have an account?', text: 'Sign in and open a support ticket; your account details are attached for you.', to: '/support', action: 'Open a ticket' },
    s.companyAddress && { icon: MapPin, title: 'Address', value: s.companyAddress }
  ].filter(Boolean);
  const socials = Object.entries(s.socials || {}).filter(([, u]) => u);
  return (
    <SiteShell revealKey={`${cards.length}-${loaded}`}>
      <PageHero eyebrow="Contact us" title="How can we help?" lead="Share your support question, concern, comment or technical issue with us, or check out our help center." cta={false} />
      <section className="pb-24">
        <div className="sx-wrap max-w-[904px]">
          <div className="grid gap-6 md:grid-cols-2">{cards.map((c) => <ContactCard key={c.title} {...c} />)}</div>
          {socials.length > 0 && (
            <div className="mt-10 text-center sx-reveal">
              <p className="font-medium">Follow us</p>
              <div className="flex flex-wrap justify-center gap-2 mt-4">
                {socials.map(([k, url]) => { const [Icon, label] = SOCIAL[k] || [ArrowUpRight, k]; return <a key={k} href={url} target="_blank" rel="noreferrer" className="sx-chip !h-10 !px-4 !text-[13px]"><Icon className="w-4 h-4" />{label}</a>; })}
              </div>
            </div>
          )}
        </div>
      </section>
    </SiteShell>
  );
}
