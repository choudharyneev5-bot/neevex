import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { SeoHead } from '../components/SeoHead';

export function NotFoundPage() {
  return (
    <PublicLayout>
      <SeoHead
        title="Page Not Found | NEEVEX"
        description="The page you requested could not be found on NEEVEX."
      />
      <section className="py-24 px-4 text-center max-w-2xl mx-auto">
        <p className="font-mono text-sm font-semibold text-[#4263EB] tabular-nums">404</p>
        <h1 className="mt-2 font-display text-4xl font-bold text-[#10172A]">
          Page not found
        </h1>
        <p className="mt-4 text-sm text-slate-600 leading-relaxed">
          The page you are looking for does not exist or has moved. Explore our services or return to the homepage.
        </p>
        <div className="mt-8 flex items-center justify-center gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#4263EB] hover:bg-[#3651C9] rounded-lg"
          >
            <ArrowLeft className="w-4 h-4" />
            Return Home
          </Link>
          <Link
            to="/contact"
            className="px-5 py-2.5 text-sm font-semibold text-[#10172A] bg-[#F5F7FB] hover:bg-slate-200 rounded-lg"
          >
            Contact Us
          </Link>
        </div>
      </section>
    </PublicLayout>
  );
}
