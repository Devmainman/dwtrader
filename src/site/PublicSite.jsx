// Router for the public website's inner pages (works signed in or out):
//   /explore/:slug  markets and products   /about  /contact  /refer   /legal/:slug
import { Routes, Route, Navigate, useParams } from 'react-router-dom';
import MarketPage, { MARKET_SLUGS } from './MarketPages';
import ProductPage, { PRODUCT_SLUGS } from './ProductPages';
import { AboutPage, ContactPage, ReferPage, LegalPage } from './ContentPages';

function Explore() {
  const { slug } = useParams();
  if (MARKET_SLUGS.includes(slug)) return <MarketPage key={slug} slug={slug} />;
  if (PRODUCT_SLUGS.includes(slug)) return <ProductPage key={slug} slug={slug} />;
  return <Navigate to="/explore/markets" replace />;
}
function Legal() {
  const { slug } = useParams();
  return ['terms', 'disclaimer', 'privacy', 'cookies'].includes(slug) ? <LegalPage key={slug} slug={slug} /> : <Navigate to="/legal/terms" replace />;
}

export const isPublicSitePath = (p) => p.startsWith('/explore') || p.startsWith('/legal') || ['/about', '/contact', '/refer'].includes(p.replace(/\/$/, ''));

export default function PublicSite() {
  return (
    <Routes>
      <Route path="/explore" element={<Navigate to="/explore/markets" replace />} />
      <Route path="/explore/:slug" element={<Explore />} />
      <Route path="/legal" element={<Navigate to="/legal/terms" replace />} />
      <Route path="/legal/:slug" element={<Legal />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/refer" element={<ReferPage />} />
    </Routes>
  );
}
