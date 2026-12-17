import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { SeoHead } from '../components/SeoHead';
import { SafeImage } from '../components/SafeImage';
import { BlogPostItem } from '../types/models';

export function BlogPage() {
  const [posts, setPosts] = useState<BlogPostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  useEffect(() => {
    fetch('/api/blog')
      .then((res) => res.json())
      .then((data) => setPosts(data.posts || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    for (const p of posts) {
      if (p.category) set.add(p.category);
    }
    return Array.from(set);
  }, [posts]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      const catMatch = selectedCategory === 'All' || post.category === selectedCategory;
      const textMatch =
        !q ||
        post.title.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [posts, selectedCategory, searchQuery]);

  return (
    <PublicLayout>
      <SeoHead
        title="Insights & Digital Growth Blog | NEEVEX"
        description="Actionable guides on SEO, website conversion architecture, Google Ads, Meta Ads, and digital branding from NEEVEX."
        canonicalPath="/blog"
      />

      <section className="bg-[#F5F7FB] border-b border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-sm font-semibold text-[#4263EB] mb-2">NEEVEX Journal</p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#10172A] max-w-3xl">
            Research-backed playbooks on search, paid media, and web design.
          </h1>

          <div className="mt-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-white border border-slate-200 rounded-xl w-fit">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    selectedCategory === cat
                      ? 'bg-[#10172A] text-white'
                      : 'text-slate-600 hover:text-[#10172A] hover:bg-[#F5F7FB]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search articles..."
                aria-label="Search blog articles"
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4263EB]"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-64 rounded-xl bg-[#F5F7FB] animate-pulse" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center border border-slate-200 rounded-xl">
              <p className="text-sm text-slate-600">No articles matched your search criteria.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {filtered.map((post, idx) => (
                <article
                  key={post.id}
                  className={`border border-slate-200 rounded-xl overflow-hidden bg-white flex flex-col justify-between ${
                    idx === 0 && post.featuredImage ? 'md:col-span-2 grid md:grid-cols-12' : ''
                  }`}
                >
                  {post.featuredImage && (
                    <Link
                      to={`/blog/${post.slug}`}
                      className={`block bg-slate-100 overflow-hidden ${
                        idx === 0 ? 'md:col-span-6 min-h-[260px]' : 'aspect-[16/9]'
                      }`}
                    >
                      <SafeImage
                        src={post.featuredImage}
                        alt={post.title}
                        fallbackLabel={post.title}
                        fallbackCategory={post.category}
                      />
                    </Link>
                  )}

                  <div
                    className={`p-7 flex flex-col justify-between ${
                      idx === 0 && post.featuredImage ? 'md:col-span-6' : ''
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500 mb-3">
                        <span className="font-semibold text-[#4263EB]">{post.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {new Date(post.publishedAt || post.createdAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                      </div>
                      <Link to={`/blog/${post.slug}`}>
                        <h2 className="font-display text-2xl font-bold text-[#10172A] hover:text-[#4263EB] transition-colors">
                          {post.title}
                        </h2>
                      </Link>
                      <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                        {post.excerpt}
                      </p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-slate-100">
                      <Link
                        to={`/blog/${post.slug}`}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#10172A] hover:text-[#4263EB]"
                      >
                        Read full article
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </PublicLayout>
  );
}
