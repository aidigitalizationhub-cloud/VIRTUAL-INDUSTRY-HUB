
import React, { useState, useEffect } from 'react';
import { ArrowRight, Loader2, Newspaper, Calendar, BookOpen, ChevronRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { ProjectStatus, Project, NewsItem } from '../types';
import { StorageService } from '../services/storageService';
import { Tr } from '../components/Tr';
import { safeExternalUrl } from '../lib/urlSafety';
import ImageWithFallback from '../components/ImageWithFallback';
import { ResearchShowcase } from '../components/home/ResearchShowcase';

const Home: React.FC = () => {
  const [marketReadyProducts, setMarketReadyProducts] = useState<Project[]>([]);
  const [showcaseProjects, setShowcaseProjects] = useState<Project[]>([]);
  const [latestNews, setLatestNews] = useState<NewsItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const allProjects = await StorageService.getProjects();
        setMarketReadyProducts(allProjects.filter(p => p.status === ProjectStatus.MarketReady || p.status === ProjectStatus.Commercialization));
        setShowcaseProjects(allProjects.filter(p => p.status !== ProjectStatus.MarketReady && p.status !== ProjectStatus.Commercialization).slice(0, 3));
        
        const allNews = await StorageService.getNews();
        setLatestNews(allNews.slice(0, 3));
      } catch (err) {
        console.error("Home Data Load Error:", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();

  }, []);

  const getThumbnail = (urlStr: string) => urlStr ? urlStr.split('|')[0] : '';

  return (
    <div className="min-h-screen bg-gray-50">
      
      <ResearchShowcase />

      {/* LIVE PRODUCTS */}
      <section className="py-16 bg-gray-50 border-y border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
           <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4 mb-12">
              <div>
                <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-ug-navy tracking-tight"><Tr text="Market-Ready Innovations" /></h2>
                <p className="mt-2 text-gray-500 font-medium text-sm"><Tr text="Validated and ready for deployment or licensing." /></p>
              </div>
              {isLoading && <Loader2 className="animate-spin text-ug-teal" />}
           </div>
           
           {marketReadyProducts.length > 0 ? (
             <div className="grid md:grid-cols-2 gap-8">
               {marketReadyProducts.map(product => (
                 <div key={product.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden flex flex-col md:flex-row hover:shadow-xl transition group">
                   <div className="md:w-2/5 h-64 md:h-auto overflow-hidden">
                       <ImageWithFallback src={getThumbnail(product.image_url)} alt={product.title} className="w-full h-full object-cover group-hover:scale-110 transition duration-700" />
                   </div>
                   <div className="p-6 md:w-3/5 flex flex-col justify-center">
                      <h3 className="text-2xl font-bold text-gray-900 mb-3 leading-tight group-hover:text-ug-teal transition-colors"><Tr text={product.title} /></h3>
                      <p className="text-gray-500 text-sm mb-6 font-medium line-clamp-2 leading-relaxed"><Tr text={product.description} /></p>
                      <button onClick={() => navigate(`/projects/${product.id}`)} className="self-start text-xs font-bold text-ug-navy border-b-2 border-ug-navy pb-1 hover:text-ug-teal hover:border-ug-teal transition uppercase tracking-wide"><Tr text="Detail Brief" /></button>
                   </div>
                 </div>
               ))}
             </div>
           ) : !isLoading && (
             <div className="bg-white p-8 rounded-2xl text-center border border-gray-100">
               <BookOpen size={48} className="mx-auto text-gray-200 mb-4" />
               <h4 className="font-bold text-lg text-ug-navy mb-1"><Tr text="Catalog Update Pending" /></h4>
               <p className="text-gray-400 text-xs font-bold uppercase tracking-wide"><Tr text="Check back soon for new commercializations." /></p>
             </div>
           )}
        </div>
      </section>

      {/* FEATURED RESEARCH PIPELINE */}
      <section className="py-16 bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
           <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4 mb-12">
              <div>
                <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-ug-navy tracking-tight"><Tr text="Active Research Pipeline" /></h2>
                <p className="mt-2 text-gray-500 font-medium text-sm"><Tr text="Pioneering discoveries from University of Ghana laboratories." /></p>
              </div>
              <Link to="/projects" className="text-xs font-bold text-ug-teal uppercase tracking-wide flex items-center gap-2 hover:text-ug-navy transition-colors">
                <Tr text="View Entire Pipeline" /> <ArrowRight size={16} />
              </Link>
           </div>

           {showcaseProjects.length > 0 ? (
             <div className="grid md:grid-cols-3 gap-8">
               {showcaseProjects.map(project => (
                 <div key={project.id} className="bg-gray-50 rounded-2xl border border-gray-100 overflow-hidden hover:shadow-xl transition flex flex-col h-full group">
                   <div className="h-48 overflow-hidden relative shrink-0">
                        <ImageWithFallback src={getThumbnail(project.image_url)} fallbackSrc="" alt={project.title} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
                      <div className="absolute top-4 left-4 bg-ug-teal text-white text-[11px] font-semibold px-3 py-1 rounded-full tracking-wide">
                        <Tr text={project.status} />
                      </div>
                   </div>
                   <div className="p-6 flex-1 flex flex-col justify-between">
                     <div>
                       <span className="text-[11px] font-bold text-gray-400 tracking-wide block mb-2"><Tr text={project.department} /></span>
                       <h3 className="text-xl font-bold text-gray-900 mb-3 leading-tight group-hover:text-ug-teal transition-colors line-clamp-2"><Tr text={project.title} /></h3>
                       <p className="text-gray-500 text-xs font-medium leading-relaxed mb-6 line-clamp-3"><Tr text={project.description} /></p>
                     </div>
                     <button onClick={() => navigate(`/projects/${project.id}`)} className="w-full py-3.5 bg-ug-navy text-white text-[11px] font-semibold tracking-wide rounded-xl hover:bg-ug-teal transition flex items-center justify-center gap-2">
                       <Tr text="Explore Case" /> <ArrowRight size={14} />
                     </button>
                   </div>
                 </div>
               ))}
             </div>
           ) : !isLoading && (
             <div className="bg-gray-50 p-8 rounded-2xl text-center border border-gray-100">
               <BookOpen size={48} className="mx-auto text-gray-200 mb-4" />
               <h4 className="font-bold text-lg text-ug-navy mb-1"><Tr text="Pipeline update in progress" /></h4>
               <p className="text-gray-400 text-xs font-bold uppercase tracking-wide"><Tr text="Academic blueprints are currently undergoing security review." /></p>
             </div>
           )}
        </div>
      </section>

      {/* LATEST INSIGHTS & DISCOVERIES */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
           <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4 mb-12">
              <div>
                <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-ug-navy tracking-tight"><Tr text="Discovery Feed" /></h2>
                <p className="mt-2 text-gray-500 font-medium text-sm"><Tr text="Autonomous news and live updates on regional health innovations." /></p>
              </div>
              <Link to="/news" className="text-xs font-bold text-ug-navy uppercase tracking-wide flex items-center gap-2 hover:text-ug-teal transition-colors">
                <Tr text="Explore Discovery Feed" /> <ArrowRight size={16} />
              </Link>
           </div>

           {latestNews.length > 0 ? (
             <div className="grid md:grid-cols-3 gap-8">
               {latestNews.map(item => (
                  <div key={item.id} onClick={() => { const url = safeExternalUrl(item.external_url); if (url) window.open(url, '_blank', 'noopener,noreferrer'); }} className="bg-white rounded-2xl border border-gray-100 overflow-hidden hover:shadow-xl transition flex flex-col h-full group cursor-pointer">
                   <div className="h-44 overflow-hidden shrink-0">
                       <ImageWithFallback src={item.image_url} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
                   </div>
                   <div className="p-6 flex-1 flex flex-col justify-between">
                     <div>
                        <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-3">
                         <span className="text-[11px] font-semibold bg-ug-navy/5 text-ug-navy px-2.5 py-1 rounded-full tracking-wider">
                           <Tr text={item.category} />
                         </span>
                         <span className="text-[11px] font-bold text-gray-400 tracking-wide flex items-center gap-1">
                           <Calendar size={12} /> {item.published_at}
                         </span>
                       </div>
                       <h3 className="text-lg font-bold text-gray-900 mb-3 leading-tight group-hover:text-ug-teal transition-colors line-clamp-2"><Tr text={item.title} /></h3>
                       <p className="text-gray-500 text-xs font-medium leading-relaxed mb-6 line-clamp-3"><Tr text={item.summary} /></p>
                     </div>
                     <span className="text-[11px] font-semibold text-ug-teal tracking-wide group-hover:translate-x-2 transition-transform inline-flex items-center gap-1.5 mt-auto">
                       <Tr text="Read Discovery" /> <ChevronRight size={16} />
                     </span>
                   </div>
                 </div>
               ))}
             </div>
           ) : !isLoading && (
             <div className="bg-white p-8 rounded-2xl text-center border border-gray-100">
               <Newspaper size={48} className="mx-auto text-gray-200 mb-4" />
               <h4 className="font-bold text-lg text-ug-navy mb-1"><Tr text="Autonomous Sync Pending" /></h4>
               <p className="text-gray-400 text-xs font-bold uppercase tracking-wide"><Tr text="Awaiting scheduled background intelligence scouting." /></p>
             </div>
           )}
        </div>
      </section>
    </div>
  );
};

export default Home;
