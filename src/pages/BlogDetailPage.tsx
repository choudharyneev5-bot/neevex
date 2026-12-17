import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { SeoHead } from '../components/SeoHead';
import { SafeImage } from '../components/SafeImage';
import { BlogPostItem } from '../types/models';

export function BlogDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [post, setPost] = useState<BlogPostItem | null>(null);
  const [related, setRelated] = useState<BlogPostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setNotFound(false);

    Promise.all([
      fetch(`/api/blog/${encodeURIComponent(slug)}`).then((r) => {
        if (r.status === 404) return null;
        return r.json();
      }),
      fetch('/api/blog').then((r) => r.json()),
    ])
      .then(([postData, listData]) => {
        if (!postData?.post) {
          setNotFound(true);
          return;
        }
        setPost(postData.post);
        const allPosts = (listData?.posts || []) as BlogPostItem[];
        setRelated(allPosts.filter((p) => p.slug !== slug).slice(0, 3));
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <PublicLayout>
        <div className="max-w-3xl mx-auto px-4 py-20 space-y-6">
          <div className="h-10 w-3/4 bg-[#F5F7FB] rounded animate-pulse" />
          <div className="h-64 w-full bg-[#F5F7FB] rounded animate-pulse" />
        </div>
      </PublicLayout>
    );
  }

  if (notFound || !post) {
    return (
      <PublicLayout>
        <SeoHead title="Article Not Found | NEEVEX" description="The requested article could not be found." />
        <div className="max-w-3xl mx-auto px-4 py-24 text-center">
          <h1 className="font-display text-3xl font-bold text-[#10172A]">Article not found</h1>
          <Link
            to="/blog"
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#4263EB] rounded-lg"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to blog
          </Link>
        </div>
      </PublicLayout>
    );
  }

  const paragraphs = post.content.split(/\n\n+/).filter(Boolean);

  return (
    <PublicLayout>
      <SeoHead
        title={post.metaTitle || `${post.title} | NEEVEX`}
        description={post.metaDescription || post.excerpt}
        canonicalPath={`/blog/${post.slug}`}
      />

      <article className="bg-white py-14 lg:py-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <Link
            to="/blog"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#10172A] mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            All Articles
          </Link>

          <div className="flex items-center gap-2 text-xs text-slate-500 mb-3">
            <span className="font-semibold text-[#4263EB]">{post.category}</span>
            <span aria-hidden="true">·</span>
            <span>
              Published{' '}
              {new Date(post.publishedAt || post.createdAt).toLocaleDateString('en-US', {
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })}
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#10172A] leading-[1.15]">
            {post.title}
          </h1>

          <p className="mt-5 text-lg text-slate-600 leading-relaxed">{post.excerpt}</p>

          {post.featuredImage && (
            <div className="mt-8 aspect-[16/9] rounded-xl overflow-hidden border border-slate-200">
              <SafeImage
                src={post.featuredImage}
                alt={post.title}
                fallbackLabel={post.title}
              />
            </div>
          )}

          <div className="mt-10 space-y-5 text-base text-[#202938] leading-[1.75]">
            {paragraphs.map((para, i) => (
              <p key={i} className="whitespace-pre-line">
                {para}
              </p>
            ))}
          </div>

          <div className="mt-12 p-8 rounded-xl bg-[#F5F7FB] border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div>
              <h2 className="font-display text-xl font-bold text-[#10172A]">
                Need help applying these principles?
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Book a free consultation with NEEVEX to review your current channels.
              </p>
            </div>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#4263EB] hover:bg-[#3651C9] rounded-lg whitespace-nowrap shrink-0"
            >
              Get Free Consultation
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </article>

      {related.length > 0 && (
        <section className="py-16 bg-[#F5F7FB] border-t border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-2xl font-bold text-[#10172A] mb-8">
              Related Articles
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {related.map((item) => (
                <Link
                  key={item.id}
                  to={`/blog/${item.slug}`}
                  className="bg-white border border-slate-200 rounded-xl p-6 hover:border-[#4263EB]/60 transition-colors"
                >
                  <p className="text-xs font-semibold text-[#4263EB] mb-2">{item.category}</p>
                  <h3 className="font-display text-lg font-bold text-[#10172A]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 line-clamp-2">{item.excerpt}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </PublicLayout>
  );
}
