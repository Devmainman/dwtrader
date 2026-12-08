// Public Help Center (/help and /help/:slug). The index shows every FAQ category with its questions
// as an accordion, a dark search bar and a category picker; /help/:slug shows one category.
// Everything comes from the admin's FAQ page.
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ChevronDown, Search } from 'lucide-react';
import { Shell, getJSON, fileUrl } from './Blog';
import { renderMarkdown } from '../lib/markdown';

function Answer({ item, open, onToggle }) {
  const html = useMemo(() => renderMarkdown(item.answer), [item.answer]);
  return (
    <div className={`ld-faq ${open ? 'is-open' : ''}`}>
      <button type="button" onClick={onToggle} aria-expanded={open}>
        <span>{item.question}</span>
        <ChevronDown />
      </button>
      <div className="ld-faq-body"><div><div className="bl-prose !text-[15px] pb-6 pr-8" dangerouslySetInnerHTML={{ __html: html }} /></div></div>
    </div>
  );
}

const plain = (s) => String(s || '').toLowerCase();

export function HelpIndex() {
  const [groups, setGroups] = useState(null); // [{ category, items }]
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [open, setOpen] = useState(null);
  useEffect(() => {
    document.title = 'Help Center';
    let alive = true;
    getJSON('/public/faq/categories')
      .then((cats) => Promise.all((cats || []).map((c) => getJSON(`/public/faq/categories/${encodeURIComponent(c.slug)}`).then((d) => ({ category: d.category || c, items: d.items || [] })).catch(() => ({ category: c, items: [] })))))
      .then((g) => { if (alive) setGroups(g.filter((x) => x.items.length)); })
      .catch(() => { if (alive) setGroups([]); });
    return () => { alive = false; };
  }, []);

  const shown = useMemo(() => {
    const term = plain(q.trim());
    return (groups || [])
      .filter((g) => cat === 'all' || g.category.slug === cat)
      .map((g) => ({ ...g, items: term.length < 2 ? g.items : g.items.filter((i) => plain(i.question).includes(term) || plain(i.answer).includes(term)) }))
      .filter((g) => g.items.length);
  }, [groups, q, cat]);

  return (
    <Shell>
      <section className="max-w-[720px] mx-auto px-5 text-center">
        <p className="ld-label ld-rise">Help Center</p>
        <h1 className="ld-display mt-4 ld-rise" style={{ animationDelay: '80ms' }}>Frequently Asked Questions.</h1>
        <p className="ld-lead mt-5 ld-rise" style={{ animationDelay: '140ms' }}>Got questions? Answers and advice from the team</p>
      </section>

      <section className="max-w-[720px] mx-auto px-5 mt-14 md:mt-16">
        <div className="hc-bar ld-rise" style={{ animationDelay: '200ms' }}>
          <label className="hc-search"><Search /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search for answers..." aria-label="Search for answers" /></label>
          <label className="hc-select">
            <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category">
              <option value="all">All</option>
              {(groups || []).map((g) => <option key={g.category.slug} value={g.category.slug}>{g.category.name}</option>)}
            </select>
            <ChevronDown />
          </label>
        </div>

        <div className="mt-8">
          {groups === null ? (
            <div className="space-y-3">{[0, 1, 2, 3].map((i) => <div key={i} className="h-12 rounded-lg bg-black/[.05] animate-pulse" />)}</div>
          ) : !groups.length ? (
            <p className="ld-lead py-16 text-center">Help articles are on their way. Please check back soon.</p>
          ) : !shown.length ? (
            <p className="ld-lead py-16 text-center">No answers match your search.</p>
          ) : shown.map((g) => (
            <div key={g.category.slug} className="hc-group">
              <h2>{g.category.name}</h2>
              {g.items.map((item) => <Answer key={item.id} item={item} open={open === item.id} onToggle={() => setOpen(open === item.id ? null : item.id)} />)}
            </div>
          ))}
        </div>
      </section>
    </Shell>
  );
}

export function HelpCategoryPage() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(0);
  useEffect(() => {
    setData(null); setError(''); setOpen(0);
    getJSON(`/public/faq/categories/${encodeURIComponent(slug)}`).then((d) => { setData(d); document.title = `${d.category.name} · Help Center`; }).catch((e) => setError(e.message));
  }, [slug]);
  const c = data?.category;

  return (
    <Shell>
      {error ? (
        <section className="max-w-[720px] mx-auto px-5 text-center py-20">
          <h1 className="ld-h2">Topic not found</h1>
          <p className="ld-lead mt-4">It may have been moved or unpublished.</p>
          <Link to="/help" className="ld-btn ld-btn-light mt-8">Back to the Help Center</Link>
        </section>
      ) : !c ? (
        <div className="max-w-[720px] mx-auto px-5 space-y-4"><div className="h-12 rounded-xl bg-black/[.05] animate-pulse" /><div className="h-64 rounded-2xl bg-black/[.05] animate-pulse" /></div>
      ) : (
        <section className="max-w-[720px] mx-auto px-5">
          <Link to="/help" className="inline-flex items-center gap-2 text-[13px] text-[#5c5c5c] hover:text-black"><ArrowLeft className="w-4 h-4" />Help Center</Link>
          <div className="mt-8 flex items-center gap-5 ld-rise">
            {c.image && <img src={fileUrl(c.image)} alt="" className="w-20 h-20 md:w-24 md:h-24 rounded-2xl object-cover shrink-0" />}
            <div>
              <h1 className="ld-h2">{c.name}</h1>
              {c.description && <p className="ld-lead mt-2 !text-[16px]">{c.description}</p>}
            </div>
          </div>
          <div className="mt-10">
            {data.items.map((item, i) => <Answer key={item.id} item={item} open={open === i} onToggle={() => setOpen(open === i ? -1 : i)} />)}
          </div>
          <div className="mt-16 ld-glass rounded-xl p-7 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div>
              <p className="ld-h3">Still need help?</p>
              <p className="ld-lead mt-2">Send us a message and our team will get back to you.</p>
            </div>
            <Link to="/contact" className="ld-btn ld-btn-light shrink-0">Contact us<ArrowRight className="w-4 h-4" /></Link>
          </div>
        </section>
      )}
    </Shell>
  );
}
