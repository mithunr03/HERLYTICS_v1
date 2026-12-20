import React, { useState } from 'react';
import { AppScreen, Article } from '../types';
import { mockArticles } from '../data/mockData';
import { BookOpen, Clock, User, X, ShieldCheck, Search } from 'lucide-react';

interface EducationHubProps {
  setScreen: (screen: AppScreen) => void;
}

export const EducationHub: React.FC<EducationHubProps> = () => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [activeArticle, setActiveArticle] = useState<Article | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const categories = ['All', 'PCOS', 'Menstrual Health', 'Nutrition', 'Stress Management', 'Hormonal Health', 'Fertility'];

  const filteredArticles = mockArticles.filter((art) => {
    const matchesCat = selectedCategory === 'All' || art.category === selectedCategory;
    const matchesSearch = art.title.toLowerCase().includes(searchQuery.toLowerCase()) || art.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <div className="min-h-[calc(100vh-80px)] p-4 sm:p-6 bg-[#FAF8F5]">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-[10px] border border-[#E4DCEB]">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#45458B]">
              <BookOpen className="w-3.5 h-3.5 text-[#45458B]" />
              <span>Evidence-Informed Educational Hub</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-[#30243D]">
              Wellness Library & Evidence Hub
            </h1>
            <p className="text-sm text-[#675A72]">
              Demystifying hormones, stress balance, and body literacy with clear expert guidance.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#675A72]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search articles & topics..."
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-[#E4DCEB] bg-white text-sm text-[#30243D] focus:outline-none focus:border-[#7654B5]"
            />
          </div>
        </div>

        {/* CATEGORIES BAR */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors shrink-0 cursor-pointer ${isSelected
                  ? 'bg-[#7654B5] text-white'
                  : 'bg-white text-[#675A72] border border-[#E4DCEB] hover:border-[#7654B5] hover:text-[#30243D]'
                  }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* ARTICLES MAGAZINE GRID */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredArticles.map((article) => (
            <div
              key={article.id}
              onClick={() => setActiveArticle(article)}
              className="bg-white rounded-[10px] border border-[#E4DCEB] overflow-hidden hover:border-[#C8B8D8] transition-colors cursor-pointer group flex flex-col justify-between"
            >
              <div>
                <div className="relative h-52 overflow-hidden">
                  <img
                    src={article.image}
                    alt={article.title}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-md bg-white/95 text-xs font-medium text-[#30243D] border border-[#E4DCEB]">
                    {article.category}
                  </span>
                </div>

                <div className="p-5 space-y-2">
                  <h3 className="text-lg font-semibold text-[#30243D] group-hover:text-[#7654B5] transition-colors leading-snug">
                    {article.title}
                  </h3>
                  <p className="text-sm text-[#675A72] leading-relaxed line-clamp-3">
                    {article.description}
                  </p>
                </div>
              </div>

              <div className="px-5 py-3.5 flex items-center justify-between text-xs text-[#675A72] border-t border-[#E4DCEB]">
                <span className="flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-[#7654B5]" />
                  <span>{article.author}</span>
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#7654B5]" />
                  <span>{article.readTime}</span>
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* ARTICLE READING MODAL */}
        {activeArticle && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white w-full max-w-4xl rounded-[16px] shadow-lg border border-[#E4DCEB] overflow-hidden my-8 max-h-[90vh] flex flex-col">

              {/* Cover Header */}
              <div className="relative h-64 shrink-0">
                <img
                  src={activeArticle.image}
                  alt={activeArticle.title}
                  className="w-full h-full object-cover"
                />
                <button
                  onClick={() => setActiveArticle(null)}
                  className="absolute top-4 right-4 p-2 rounded-lg bg-white/95 text-[#30243D] border border-[#E4DCEB] hover:bg-white transition-colors cursor-pointer"
                >
                  <X className="w-[18px] h-[18px]" />
                </button>
                <div className="absolute bottom-4 left-5 px-3 py-1 rounded-md bg-white/95 text-xs font-medium text-[#30243D] border border-[#E4DCEB]">
                  {activeArticle.category} · {activeArticle.readTime}
                </div>
              </div>

              {/* Article Content */}
              <div className="p-6 sm:p-8 overflow-y-auto space-y-5">
                <div className="space-y-1.5">
                  <h2 className="text-2xl sm:text-3xl font-semibold text-[#30243D] leading-tight">
                    {activeArticle.title}
                  </h2>
                  <div className="text-xs text-[#675A72] flex items-center gap-2.5">
                    <span>By {activeArticle.author}</span>
                    <span>·</span>
                    <span>Published {activeArticle.date}</span>
                  </div>
                </div>

                <div className="space-y-4 text-sm text-[#30243D] leading-relaxed border-t border-[#E4DCEB] pt-5">
                  {activeArticle.content.map((paragraph, i) => (
                    <p key={i} className="whitespace-pre-line">
                      {paragraph}
                    </p>
                  ))}
                </div>

                {/* Medical Safety Disclaimer Callout */}
                <div className="p-4 rounded-lg bg-[#FAF8F5] border border-[#E4DCEB] text-xs text-[#675A72] flex items-center gap-3">
                  <ShieldCheck className="w-[18px] h-[18px] text-[#7654B5] shrink-0" />
                  <p>
                    This article is for educational awareness. Always consult your healthcare provider or doctor regarding personal health symptoms or medical treatment.
                  </p>
                </div>
              </div>

            </div>
          </div>
        )}

      </div>
    </div>
  );
};
