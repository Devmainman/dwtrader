// /nfts — NFT marketplace: browse and buy (from the platform or other users), own, and
// list your NFTs for resale. Data: /api/nfts, /api/nfts/mine, /api/nfts/activity.
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Image as ImageIcon, Search, Tag, ShoppingBag, ArrowDownLeft, ArrowUpRight, Layers } from 'lucide-react';
import { nftApi, apiError } from '../../api/products';
import { STATIC_BASE_URL } from '../../api/config';
import { useUserAuth } from '../../context/UserAuthContext';
import { toast } from '../../lib/toast';
import { Page, Panel, Button, Badge, Modal, Field, inputClass, Tabs, Loading, ErrorState, Empty, useLoader, formatMoney, stagger } from './ui';

const src = (u) => (!u ? '' : /^https?:/.test(u) ? u : `${STATIC_BASE_URL}${u}`);

function NftImage({ url, className = '' }) {
  const [bad, setBad] = useState(false);
  return url && !bad
    ? <img src={src(url)} alt="" loading="lazy" onError={() => setBad(true)} className={`w-full h-full object-cover ${className}`} />
    : <div className={`w-full h-full flex items-center justify-center bg-white/[.04] text-neutral-600 ${className}`}><ImageIcon className="w-8 h-8" /></div>;
}

function Card({ it, currency, onOpen, i, foot }) {
  return (
    <li {...stagger(i)}>
      <button type="button" data-no-busy onClick={() => onOpen(it)} className="w-full text-left dash-panel overflow-hidden hover:-translate-y-0.5 transition group">
        <div className="aspect-square overflow-hidden"><NftImage url={it.image} className="group-hover:scale-[1.03] transition-transform duration-300" /></div>
        <div className="p-3">
          <p className="text-[11px] text-neutral-500 truncate">{it.collection}</p>
          <p className="text-[13px] font-semibold truncate">{it.name}</p>
          {foot || (
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold tabular-nums">{formatMoney(it.price, currency)}</span>
              {it.source === 'resale' && <Badge tone="info">Resale</Badge>}
            </div>
          )}
        </div>
      </button>
    </li>
  );
}

function BuySheet({ id, onClose, onBought }) {
  const { data, loading, error } = useLoader(() => nftApi.get(id), [id]);
  const { user, refreshUser } = useUserAuth();
  const [busy, setBusy] = useState(false);
  const it = data?.item;
  const cur = data?.currency || user?.currency || 'USD';
  const short = it && (user?.balance ?? 0) < it.price;
  const buy = async () => {
    setBusy(true);
    try {
      const r = await nftApi.buy(id);
      toast.success(r.message || 'Bought');
      refreshUser?.();
      onBought();
      onClose();
    } catch (e) { toast.error(apiError(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open title={it?.name || 'NFT'} onClose={onClose}
      footer={it && !it.mine && (
        <Button className="w-full h-11" busy={busy} disabled={busy || short || !it.forSale} onClick={buy}>
          {short ? 'Not enough balance' : `Buy for ${formatMoney(it.price, cur)}`}
        </Button>
      )}>
      {loading && !data ? <Loading rows={3} /> : error ? <ErrorState message={error} /> : (
        <div className="space-y-4">
          <div className="aspect-square rounded-2xl overflow-hidden border border-white/10"><NftImage url={it.image} /></div>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[12px] text-neutral-500">{it.collection}</p>
              <p className="text-[17px] font-semibold tracking-[-0.01em]">{it.name}</p>
            </div>
            <Badge tone={it.source === 'resale' ? 'info' : 'success'}>{it.source === 'resale' ? 'Resale' : 'From the marketplace'}</Badge>
          </div>
          {it.description && <p className="text-[13px] text-neutral-300 whitespace-pre-line">{it.description}</p>}
          <dl className="grid grid-cols-2 gap-2 text-[12px]">
            {[['Price', formatMoney(it.price, cur)], ['Last sale', it.lastSalePrice != null ? formatMoney(it.lastSalePrice, cur) : '—'], ['Chain', it.chain || '—'], ['Token ID', it.tokenId || '—']].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-white/[.03] border border-white/[.06] px-3 py-2"><dt className="text-[10px] text-neutral-500">{k}</dt><dd className="font-medium tabular-nums truncate">{v}</dd></div>
            ))}
          </dl>
          {data.history?.length > 0 && (
            <div>
              <p className="text-[12px] font-semibold mb-1.5">Sales</p>
              <ul className="divide-y divide-white/[.06] text-[12px]">
                {data.history.map((h, i) => (
                  <li key={i} className="py-2 flex justify-between"><span className="text-neutral-400">{new Date(h.at).toLocaleDateString()} · {h.kind === 'primary' ? 'marketplace' : 'resale'}</span><span className="tabular-nums">{formatMoney(h.price, cur)}</span></li>
                ))}
              </ul>
            </div>
          )}
          {it.mine && <p className="text-[12px] text-emerald-400">You own this NFT.</p>}
          {short && <p className="text-[12px] text-amber-300">Your balance is {formatMoney(user?.balance || 0, cur)}. Deposit to buy this NFT.</p>}
        </div>
      )}
    </Modal>
  );
}

function SellSheet({ it, currency, fee, onClose, onDone }) {
  const [price, setPrice] = useState(it.salePrice ? String(it.salePrice) : '');
  const [busy, setBusy] = useState(null);
  const n = Number(price) || 0;
  const get = Math.max(0, n - (n * fee) / 100);
  const run = async (key, fn) => {
    setBusy(key);
    try { const r = await fn(); toast.success(r.message); onDone(); onClose(); } catch (e) { toast.error(apiError(e)); } finally { setBusy(null); }
  };
  return (
    <Modal open title={it.forSale && it.mine ? `Listed · ${it.name}` : `Sell ${it.name}`} onClose={onClose}
      footer={<div className="flex gap-2 w-full">
        {it.salePrice != null && <Button variant="secondary" className="flex-1 h-11" busy={busy === 'unlist'} disabled={!!busy} onClick={() => run('unlist', () => nftApi.unlist(it.id))}>Remove listing</Button>}
        <Button className="flex-1 h-11" busy={busy === 'sell'} disabled={!!busy || !(n > 0)} onClick={() => run('sell', () => nftApi.sell(it.id, n))}>{it.salePrice != null ? 'Update price' : 'List for sale'}</Button>
      </div>}>
      <div className="space-y-4">
        <div className="flex gap-3 items-center">
          <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0"><NftImage url={it.image} /></div>
          <div className="min-w-0"><p className="text-[11px] text-neutral-500 truncate">{it.collection}</p><p className="text-[14px] font-semibold truncate">{it.name}</p>
            {it.paid && <p className="text-[11px] text-neutral-500">You paid {formatMoney(it.paid.amount, it.paid.currency)}</p>}</div>
        </div>
        <Field label={`Asking price (${currency})`} hint={`Marketplace price now: ${formatMoney(it.platformPrice, currency)}`}>
          <input type="number" min="0" step="any" inputMode="decimal" className={inputClass} value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0.00" />
        </Field>
        <dl className="text-[12px] divide-y divide-white/[.06]">
          <div className="flex justify-between py-2"><dt className="text-neutral-500">Platform fee ({fee}%)</dt><dd className="tabular-nums">{formatMoney((n * fee) / 100, currency)}</dd></div>
          <div className="flex justify-between py-2 font-semibold"><dt>You receive when it sells</dt><dd className="tabular-nums">{formatMoney(get, currency)}</dd></div>
        </dl>
        <p className="text-[11px] text-neutral-500">Other users can buy it at this price. The money goes to your balance as soon as it sells.</p>
      </div>
    </Modal>
  );
}

export default function Nfts() {
  const [params, setParams] = useSearchParams();
  const tab = ['market', 'mine', 'activity'].includes(params.get('tab')) ? params.get('tab') : 'market';
  const setTab = (t) => setParams(t === 'market' ? {} : { tab: t }, { replace: true });
  const [search, setSearch] = useState('');
  const [collection, setCollection] = useState('');
  const [sort, setSort] = useState('new');
  const [open, setOpen] = useState(null);
  const [selling, setSelling] = useState(null);

  const market = useLoader(() => nftApi.market({ collection: collection || undefined, sort: sort === 'new' ? undefined : sort }), [collection, sort]);
  const mine = useLoader(() => nftApi.mine(), []);
  const activity = useLoader(() => (tab === 'activity' ? nftApi.activity() : Promise.resolve(null)), [tab]);
  const refresh = () => { market.reload(); mine.reload(); };
  useEffect(() => { if (tab === 'mine') mine.reload(); }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps

  const cur = market.data?.currency || mine.data?.currency || 'USD';
  const items = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (market.data?.items || []).filter((it) => !it.mine && (!q || it.name.toLowerCase().includes(q) || it.collection.toLowerCase().includes(q)));
  }, [market.data, search]);
  const myItems = mine.data?.items || [];
  const closed = market.data && market.data.enabled === false;

  return (
    <Page title="NFTs" subtitle="Buy NFTs, keep them, or resell them to other users" icon={Layers}>
      <Tabs value={tab} onChange={setTab}
        how={[['Browse', 'NFTs come from the marketplace or from other users reselling theirs.'], ['Buy', 'The price is paid from your balance and the NFT is yours right away.'], ['Resell', `Set your own price in My NFTs. When someone buys it, you get the price minus a ${market.data?.resaleFeePercent ?? '…'}% fee.`]]}
        tabs={[{ value: 'market', label: 'Marketplace' }, { value: 'mine', label: myItems.length ? `My NFTs (${myItems.length})` : 'My NFTs' }, { value: 'activity', label: 'Activity' }]} />

      {closed && <p className="mb-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 px-4 py-3 text-[12px] text-amber-300">The NFT marketplace is closed right now. You can still view your NFTs.</p>}

      {tab === 'market' && (
        <>
          <div className="flex flex-col sm:flex-row gap-2 mb-4">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500" />
              <input className="w-full h-11 rounded-full bg-white/[.04] border border-white/10 pl-10 pr-4 text-[13px] text-zinc-100 placeholder:text-neutral-500 outline-none focus:border-blue-500/60" placeholder="Search NFTs or collections" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <select className={`${inputClass} sm:w-48 !h-11 !rounded-full`} value={collection} onChange={(e) => setCollection(e.target.value)}>
              <option value="">All collections</option>
              {(market.data?.collections || []).map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select className={`${inputClass} sm:w-44 !h-11 !rounded-full`} value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="new">Newest</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option>
            </select>
          </div>
          {market.loading && !market.data ? <Loading rows={4} /> : market.error ? <ErrorState message={market.error} onRetry={market.reload} /> : !items.length ? (
            <Panel><Empty icon={ShoppingBag} title="No NFTs for sale" text={search || collection ? 'Try another search or collection.' : 'New NFTs will appear here when they are listed.'} /></Panel>
          ) : (
            <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {items.map((it, i) => <Card key={it.id} it={it} i={i} currency={cur} onOpen={(x) => setOpen(x.id)} />)}
            </ul>
          )}
        </>
      )}

      {tab === 'mine' && (
        mine.loading && !mine.data ? <Loading rows={3} /> : mine.error ? <ErrorState message={mine.error} onRetry={mine.reload} /> : !myItems.length ? (
          <Panel><Empty icon={Layers} title="You don’t own any NFTs yet" text="Buy one in the Marketplace and it will appear here." action={<Button onClick={() => setTab('market')}>Browse NFTs</Button>} /></Panel>
        ) : (
          <>
            <Panel className="mb-4"><div className="flex items-center justify-between"><span className="text-[12px] text-neutral-500">Value at marketplace prices</span><span className="text-[17px] font-semibold tabular-nums">{formatMoney(mine.data.value, mine.data.currency)}</span></div></Panel>
            <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {myItems.map((it, i) => (
                <Card key={it.id} it={it} i={i} currency={mine.data.currency} onOpen={(x) => setSelling(x)}
                  foot={<div className="mt-2 flex items-center justify-between gap-2">
                    {it.salePrice != null
                      ? <><span className="text-[12px] tabular-nums">{formatMoney(it.salePrice, mine.data.currency)}</span><Badge tone="warning">Listed</Badge></>
                      : <><span className="text-[11px] text-neutral-500">Not for sale</span><span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-400"><Tag className="w-3 h-3" />Sell</span></>}
                  </div>} />
              ))}
            </ul>
          </>
        )
      )}

      {tab === 'activity' && (
        activity.loading && !activity.data ? <Loading rows={3} /> : activity.error ? <ErrorState message={activity.error} onRetry={activity.reload} /> : !activity.data?.length ? (
          <Panel><Empty icon={ArrowUpRight} title="No NFT activity yet" text="Your NFT purchases and sales will show here." /></Panel>
        ) : (
          <Panel>
            <ul className="divide-y divide-white/[.06]">
              {activity.data.map((a, i) => (
                <li key={a.id} {...stagger(i)} className={`${stagger(i).className} py-3 flex items-center gap-3`}>
                  <div className="w-11 h-11 rounded-xl overflow-hidden shrink-0"><NftImage url={a.image} /></div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-semibold truncate">{a.name}</p>
                    <p className="text-[11px] text-neutral-500 truncate">{a.side === 'buy' ? `Bought from ${a.from}` : 'Sold to another user'} · {new Date(a.at).toLocaleString()}</p>
                  </div>
                  <span className={`inline-flex items-center gap-1 text-[13px] font-semibold tabular-nums ${a.side === 'buy' ? 'text-zinc-100' : 'text-emerald-400'}`}>
                    {a.side === 'buy' ? <ArrowUpRight className="w-3.5 h-3.5 text-neutral-500" /> : <ArrowDownLeft className="w-3.5 h-3.5" />}
                    {a.side === 'buy' ? '−' : '+'}{formatMoney(a.amount, a.currency)}
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        )
      )}

      {open && <BuySheet id={open} onClose={() => setOpen(null)} onBought={refresh} />}
      {selling && <SellSheet it={selling} currency={mine.data?.currency || cur} fee={market.data?.resaleFeePercent ?? 0} onClose={() => setSelling(null)} onDone={refresh} />}
    </Page>
  );
}
