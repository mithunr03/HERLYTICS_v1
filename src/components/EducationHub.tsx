import React, { useState } from 'react';
import { AppScreen, Article } from '../types';
import { mockArticles } from '../data/mockData';
import { BookOpen, Clock, User, X, ShieldCheck, Sparkles, Search } from 'lucide-react';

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
    <div className="min-h-[calc(100vh-80px)] p-4 sm:p-6 lg:p-8 bg-[#FAF8F6]">
      <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in">
        
        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 sm:p-8 rounded-3xl border border-[#E9E1E3]">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F3F0FA] border border-[#DED7F0] text-[#48386E] text-xs font-semibold">
              <BookOpen className="w-3.5 h-3.5 text-[#5E4B8B]" />
              <span>Evidence-Informed Educational Hub</span>
            </div>
            <h1 className="text-3xl font-bold text-[#292329]">
              Wellness Library & Evidence Hub
            </h1>
            <p className="text-sm text-[#6E6269]">
              Demystifying hormones, stress balance, and body literacy with clear expert guidance.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6E6269]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search articles & topics..."
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-[#E9E1E3] bg-[#FAF8F6]/60 text-xs text-[#292329] focus:outline-none focus:border-[#D97A88] focus:bg-white"
            />
          </div>
        </div>

        {/* CATEGORIES BAR */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-2xl text-xs font-semibold transition-all shrink-0 ${
                  isSelected
                    ? 'bg-[#5E4B8B] text-white'
                    : 'bg-white text-[#635B60] border border-[#E8E2DE] hover:border-[#5E4B8B]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* ARTICLES MAGAZINE GRID */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {filteredArticles.map((article) => (
            <div
              key={article.id}
              onClick={() => setActiveArticle(article)}
              className="bg-white rounded-3xl border border-[#E9E1E3] overflow-hidden shadow-xs hover:shadow-lg hover:-translate-y-1 transition-all duration-300 cursor-pointer group flex flex-col justify-between"
            >
              <div>
                <div className="relative h-60 overflow-hidden">
                  <img
                    src={article.image}
                    alt={article.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <span className="absolute top-4 left-4 px-3.5 py-1 rounded-full bg-white/90 backdrop-blur-sm text-xs font-bold text-[#292329]">
                    {article.category}
                  </span>
                </div>

                <div className="p-6 sm:p-8 space-y-3">
                  <h3 className="text-2xl font-bold text-[#292329] group-hover:text-[#8B3A56] transition-colors leading-snug">
                    {article.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#6E6269] leading-relaxed line-clamp-3">
                    {article.description}
                  </p>
                </div>
              </div>

              <div className="p-6 sm:p-8 pt-0 flex items-center justify-between text-xs text-[#6E6269] border-t border-[#FAF8F6] pt-4">
                <span className="flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-[#8B3A56]" />
                  <span>{article.author}</span>
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#8E6EA8]" />
                  <span>{article.readTime}</span>
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* ARTICLE READING MODAL */}
        {activeArticle && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in">
            <div className="bg-white w-full max-w-4xl rounded-3xl shadow-2xl border border-[#E9E1E3] overflow-hidden my-8 max-h-[90vh] flex flex-col">
              
              {/* Cover Header */}
              <div className="relative h-72 shrink-0">
                <img
                  src={activeArticle.image}
                  alt={activeArticle.title}
                  className="w-full h-full object-cover"
                />
                <button
                  onClick={() => setActiveArticle(null)}
                  className="absolute top-4 right-4 p-2.5 rounded-full bg-white/90 backdrop-blur-sm text-[#292329] hover:bg-white transition-all shadow-md"
                >
                  <X className="w-5 h-5" />
                </button>
                <div className="absolute bottom-4 left-6 px-4 py-1.5 rounded-full bg-white/90 text-xs font-bold text-[#292329]">
                  {activeArticle.category} · {activeArticle.readTime}
                </div>
              </div>

              {/* Article Content */}
              <div className="p-6 sm:p-10 overflow-y-auto space-y-6">
                <div className="space-y-2">
                  <h2 className="text-3xl sm:text-4xl font-bold text-[#292329] leading-tight">
                    {activeArticle.title}
                  </h2>
                  <div className="text-xs text-[#6E6269] flex items-center gap-3">
                    <span>By {activeArticle.author}</span>
                    <span>·</span>
                    <span>Published {activeArticle.date}</span>
                  </div>
                </div>

                <div className="space-y-4 text-sm text-[#292329] leading-relaxed border-t border-[#E9E1E3] pt-6 font-normal">
                  {activeArticle.content.map((paragraph, i) => (
                    <p key={i} className="whitespace-pre-line">
                      {paragraph}
                    </p>
                  ))}
                </div>

                {/* Medical Safety Disclaimer Callout */}
                <div className="p-4 rounded-2xl bg-[#F9ECEC] border border-[#EEDBDD] text-xs text-[#6E6269] flex items-center gap-3">
                  <ShieldCheck className="w-5 h-5 text-[#8B3A56] shrink-0" />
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
