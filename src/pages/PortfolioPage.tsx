import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, X } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { SeoHead } from '../components/SeoHead';
import { SafeImage } from '../components/SafeImage';
import { ProjectItem } from '../types/models';

const CATEGORIES = [
  'All',
  'Website Development',
  'SEO',
  'Social Media',
  'Branding',
  'Performance Marketing',
];

export function PortfolioPage() {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('All');
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);

  useEffect(() => {
    fetch('/api/projects')
      .then((res) => res.json())
      .then((data) => setProjects(data.projects || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    if (activeCategory === 'All') return projects;
    return projects.filter((p) => p.category === activeCategory);
  }, [projects, activeCategory]);

  return (
    <PublicLayout>
      <SeoHead
        title="Portfolio & Case Studies | NEEVEX"
        description="Explore NEEVEX work across Website Development, SEO, Social Media, Branding, and Performance Marketing."
        canonicalPath="/portfolio"
      />

      <section className="bg-[#F5F7FB] border-b border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-sm font-semibold text-[#4263EB] mb-2">Portfolio</p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#10172A] max-w-3xl">
            Digital systems crafted for clarity, speed, and acquisition.
          </h1>

          {/* Category Filter Controls */}
          <div className="mt-8 flex flex-wrap items-center gap-1.5 p-1.5 bg-white border border-slate-200 rounded-xl w-fit">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  activeCategory === cat
                    ? 'bg-[#10172A] text-white'
                    : 'text-slate-600 hover:text-[#10172A] hover:bg-[#F5F7FB]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-80 rounded-xl bg-[#F5F7FB] animate-pulse" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center border border-slate-200 rounded-xl">
              <p className="text-sm text-slate-600">
                No projects found in the {activeCategory} category.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filtered.map((project) => (
                <article
                  key={project.id}
                  className="border border-slate-200 rounded-xl overflow-hidden bg-white flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[4/3] bg-slate-100 overflow-hidden border-b border-slate-200">
                      <SafeImage
                        src={project.image}
                        alt={project.title}
                        fallbackLabel={project.title}
                        fallbackCategory={project.category}
                      />
                    </div>
                    <div className="p-6">
                      <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
                        <span className="font-semibold text-[#4263EB]">{project.category}</span>
                        {project.isDemo && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Illustrative Demo Showcase</span>
                          </>
                        )}
                      </div>
                      <h2 className="font-display text-xl font-bold text-[#10172A]">
                        {project.title}
                      </h2>
                      <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                        {project.description}
                      </p>
                    </div>
                  </div>

                  <div className="px-6 pb-6 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedProject(project)}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#10172A] hover:text-[#4263EB]"
                    >
                      View Case Details
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    {project.projectUrl && (
                      <a
                        href={project.projectUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#10172A]"
                      >
                        Live Site
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Project Details Modal */}
      {selectedProject && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-project-title"
        >
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 sticky top-0 bg-white">
              <div className="text-xs text-slate-500 flex items-center gap-2">
                <span className="font-semibold text-[#4263EB]">{selectedProject.category}</span>
                {selectedProject.isDemo && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Illustrative Demo Showcase</span>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                aria-label="Close project details"
                className="p-2 rounded-lg text-slate-500 hover:text-[#10172A] hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {selectedProject.image && (
                <div className="aspect-[16/9] rounded-lg overflow-hidden border border-slate-200">
                  <SafeImage
                    src={selectedProject.image}
                    alt={selectedProject.title}
                    fallbackLabel={selectedProject.title}
                  />
                </div>
              )}

              <h2 id="modal-project-title" className="font-display text-2xl font-bold text-[#10172A]">
                {selectedProject.title}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">{selectedProject.description}</p>

              {selectedProject.challenge && (
                <div>
                  <h3 className="font-display text-sm font-bold text-[#10172A] mb-1">
                    Project Context & Challenge
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {selectedProject.challenge}
                  </p>
                </div>
              )}

              {selectedProject.solution && (
                <div>
                  <h3 className="font-display text-sm font-bold text-[#10172A] mb-1">
                    NEEVEX Architecture & Solution
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {selectedProject.solution}
                  </p>
                </div>
              )}

              {selectedProject.results && (
                <div className="p-4 rounded-lg bg-[#F5F7FB] border border-slate-200">
                  <h3 className="font-display text-xs font-semibold text-slate-500 mb-1">
                    Outcome & Notes
                  </h3>
                  <p className="text-sm font-medium text-[#10172A]">{selectedProject.results}</p>
                </div>
              )}

              <div className="pt-3 flex flex-wrap items-center gap-3">
                <Link
                  to={`/contact?service=${encodeURIComponent(selectedProject.category)}`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#4263EB] hover:bg-[#3651C9] rounded-lg"
                >
                  Build Something Similar
                  <ArrowRight className="w-4 h-4" />
                </Link>
                {selectedProject.projectUrl && (
                  <a
                    href={selectedProject.projectUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#10172A] bg-[#F5F7FB] hover:bg-slate-200 rounded-lg"
                  >
                    Visit Project
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </PublicLayout>
  );
}
