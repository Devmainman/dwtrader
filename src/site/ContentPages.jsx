// Company and legal pages: About us, Refer a friend, Terms, Disclaimer, Privacy, Cookies (text
// edited in Admin → Site pages), and Contact (details from Admin → Site Settings).
import { Link } from 'react-router-dom';
import { ArrowRight, Mail, Phone, MapPin, MessageCircle, LifeBuoy, Ticket, Gift, ArrowUpRight, Send, Instagram, Facebook, Linkedin, Youtube, Twitter } from 'lucide-react';
import SiteShell, { LEGAL } from './chrome';
import { usePoll, loadPage, useSettings, fmtMoney } from './data';
import { PageHero, Empty } from './ui';
import { renderMarkdown } from '../lib/markdown';

const LEGAL_SLUGS = { terms: 'Terms of service', disclaimer: 'Disclaimer', privacy: 'Privacy policy', cookies: 'Cookies policy' };

function TextPage({ slug, crumbs, aside, children }) {
  const { data, loading, error } = usePoll(() => loadPage(slug), 0, [slug]);
  const updated = data?.updatedAt ? new Date(data.updatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : null;
  return (
    <SiteShell revealKey={data?.slug}>
      <PageHero eyebrow={crumbs[crumbs.length - 1].label} title={data?.title || (loading ? '' : crumbs[crumbs.length - 1].label)} lead={data?.summary} crumbs={crumbs} aside={aside} />
      <section className="pb-24">
        <div className="sx-wrap grid gap-12 lg:grid-cols-[minmax(0,1fr)_260px]">
          <div>
            {children}
            {loading && !data ? (
              <div className="space-y-3 max-w-[760px]">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="sx-skel h-4" style={{ width: `${70 + (i * 13) % 30}%` }} />)}</div>
            ) : !data ? (
              <div className="sx-panel-solid"><Empty offline={!!error} title="This page is unavailable right now" text="Please try again in a moment." /></div>
            ) : (
              // renderMarkdown escapes all text first; only its own formatting becomes HTML.
              <article className="sx-prose max-w-[760px]" dangerouslySetInnerHTML={{ __html: renderMarkdown(data.body) }} />
            )}
            {updated && <p className="text-[12px] sx-dim mt-10">Last updated {updated}</p>}
          </div>
          <aside className="lg:sticky lg:top-28 self-start">
            {LEGAL_SLUGS[slug] && (
              <nav className="sx-panel p-4" aria-label="Legal pages">
                <p className="text-[11px] sx-mono uppercase tracking-[.1em] sx-dim px-2 mb-2">Legal</p>
                {LEGAL.map((l) => <Link key={l.to} to={l.to} className={`block px-2 py-2 rounded-lg text-[14px] ${l.to.endsWith(`/${slug}`) ? 'bg-white/[.05] text-white' : 'sx-muted hover:text-white'}`}>{l.title}</Link>)}
              </nav>
            )}
            {!LEGAL_SLUGS[slug] && (
              <div className="sx-panel p-5">
                <p className="font-medium">Questions?</p>
                <p className="text-[13px] sx-muted mt-2 leading-relaxed">The Help Center has answers to common questions, or get in touch with us directly.</p>
                <div className="flex flex-col gap-2 mt-4"><Link to="/help" className="sx-btn sx-btn-ghost sx-btn-sm">Help Center</Link><Link to="/contact" className="sx-btn sx-btn-ghost sx-btn-sm">Contact</Link></div>
              </div>
            )}
          </aside>
        </div>
      </section>
    </SiteShell>
  );
}

export function LegalPage({ slug }) {
  if (!LEGAL_SLUGS[slug]) return null;
  return <TextPage slug={slug} crumbs={[{ label: 'Legal' }, { label: LEGAL_SLUGS[slug] }]} />;
}

export function AboutPage() {
  return <TextPage slug="about" crumbs={[{ label: 'Company' }, { label: 'About us' }]} />;
}

export function ReferPage() {
  const s = useSettings();
  const reward = s.referralReward;
  return (
    <TextPage slug="refer" crumbs={[{ label: 'Company' }, { label: 'Refer a friend' }]}
      aside={reward > 0 && (
        <div className="sx-panel p-6 lg:justify-self-end w-full max-w-[360px]">
          <span className="sx-icon-box"><Gift className="w-[18px] h-[18px]" /></span>
          <p className="text-[13px] sx-muted mt-5">Reward for each friend who signs up</p>
          <p className="sx-num text-[36px] mt-1">{fmtMoney(reward, s.baseCurrency || 'USD', 2)}</p>
          <p className="text-[12px] sx-dim mt-2">Shown in our base currency; paid in yours at the current rate.</p>
          <div className="flex flex-wrap gap-2 mt-5"><Link to="/signup" className="sx-btn sx-btn-primary sx-btn-sm">Get your link<ArrowRight className="w-4 h-4" /></Link><Link to="/auth" className="sx-btn sx-btn-ghost sx-btn-sm">Log in</Link></div>
        </div>
      )} />
  );
}

const SOCIAL = { telegram: [Send, 'Telegram'], x: [Twitter, 'X'], instagram: [Instagram, 'Instagram'], facebook: [Facebook, 'Facebook'], linkedin: [Linkedin, 'LinkedIn'], youtube: [Youtube, 'YouTube'] };

export function ContactPage() {
  const s = useSettings();
  const loaded = Object.keys(s).length > 0;
  const cards = [
    s.supportEmail && { icon: Mail, title: 'Email', value: s.supportEmail, href: `mailto:${s.supportEmail}`, note: 'We reply as soon as we can.' },
    s.supportPhone && { icon: Phone, title: 'Phone', value: s.supportPhone, href: `tel:${s.supportPhone.replace(/[^\d+]/g, '')}` },
    s.supportWhatsapp && { icon: MessageCircle, title: 'WhatsApp', value: s.supportWhatsapp, href: `https://wa.me/${s.supportWhatsapp.replace(/[^\d]/g, '')}` },
    s.companyAddress && { icon: MapPin, title: 'Address', value: s.companyAddress }
  ].filter(Boolean);
  const socials = Object.entries(s.socials || {}).filter(([, u]) => u);
  return (
    <SiteShell revealKey={cards.length}>
      <PageHero eyebrow="Contact" title="Talk to us." lead="Questions about your account, a payment or anything else: here is how to reach us." crumbs={[{ label: 'Company' }, { label: 'Contact' }]} />
      <section className="pb-24">
        <div className="sx-wrap space-y-4">
          {cards.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {cards.map(({ icon: Icon, title, value, href, note }, i) => {
                const body = (
                  <>
                    <span className="sx-icon-box"><Icon className="w-[18px] h-[18px]" /></span>
                    <p className="text-[12px] sx-dim sx-mono uppercase tracking-[.08em] mt-5">{title}</p>
                    <p className="mt-2 text-[15px] break-words whitespace-pre-line">{value}</p>
                    {note && <p className="text-[12px] sx-muted mt-2">{note}</p>}
                  </>
                );
                return href
                  ? <a key={title} href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className="sx-panel sx-card-hover p-5 sx-reveal" style={{ transitionDelay: `${i * 60}ms` }}>{body}</a>
                  : <div key={title} className="sx-panel p-5 sx-reveal" style={{ transitionDelay: `${i * 60}ms` }}>{body}</div>;
              })}
            </div>
          )}
          <div className="grid gap-3 md:grid-cols-2">
            <Link to="/help" className="sx-panel sx-card-hover p-6 flex gap-4 sx-reveal">
              <span className="sx-icon-box shrink-0"><LifeBuoy className="w-[18px] h-[18px]" /></span>
              <span><span className="block font-medium">Help Center</span><span className="block text-[13px] sx-muted mt-1">Answers to the questions we hear most, available any time.</span></span>
              <ArrowUpRight className="w-4 h-4 sx-dim ml-auto shrink-0" />
            </Link>
            <Link to="/support" className="sx-panel sx-card-hover p-6 flex gap-4 sx-reveal">
              <span className="sx-icon-box shrink-0"><Ticket className="w-[18px] h-[18px]" /></span>
              <span><span className="block font-medium">Already have an account?</span><span className="block text-[13px] sx-muted mt-1">Sign in and open a support ticket; your account details are attached for you.</span></span>
              <ArrowUpRight className="w-4 h-4 sx-dim ml-auto shrink-0" />
            </Link>
          </div>
          {socials.length > 0 && (
            <div className="sx-panel p-6 sx-reveal">
              <p className="font-medium">Follow us</p>
              <div className="flex flex-wrap gap-2 mt-4">
                {socials.map(([k, url]) => { const [Icon, label] = SOCIAL[k] || [ArrowUpRight, k]; return <a key={k} href={url} target="_blank" rel="noreferrer" className="sx-chip !h-10 !px-4 !text-[13px] hover:!text-white"><Icon className="w-4 h-4" />{label}</a>; })}
              </div>
            </div>
          )}
          {loaded && !cards.length && !socials.length && <p className="text-[13px] sx-muted">The Help Center and support tickets are the quickest ways to reach us.</p>}
        </div>
      </section>
    </SiteShell>
  );
}
