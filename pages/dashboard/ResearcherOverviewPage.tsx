import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronUp, Check, Pencil, Trash2, MessageSquare, Clock, File, Activity } from 'lucide-react';
import { Project, User, ProjectStatus } from '../../types';
import { StorageService } from '../../services/storageService';
import { useToast } from '../../contexts/ToastContext';
import { SectionTitle } from '../../components/dashboard/DashboardPrimitives';
import { BookmarkedProjectsList } from '../../components/dashboard/DashboardWidgets';
import { AttentionPanel, OverviewDiscoveryPanel, OverviewMetrics, OverviewSkeleton, OverviewWelcome, RecentActivityPanel, isUnderReview, projectLastUpdated, requiresAttention, type ProjectOverviewFilter } from '../../components/dashboard/OverviewPanels';
import ImageWithFallback from '../../components/ImageWithFallback';
import { disclosureWorkspacePath } from '../../lib/workspaceLinks';
export const ResearcherOverviewPage = ({ 
  user, 
  onUpdate, 
  onOpenModal, 
  refreshTrigger,
  setActiveTab,
  setLocalInitialThreadId
}: { 
  user: User | null; 
  onUpdate: () => void; 
  onOpenModal: (p: Project | null) => void; 
  refreshTrigger: number;
  setActiveTab?: (tab: 'overview' | 'matches' | 'messages' | 'profile') => void;
  setLocalInitialThreadId?: (id: string | null) => void;
}) => {
  const { t } = useTranslation();
  const [projects, setProjects] = useState<Project[]>([]);
  const [eois, setEois] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [projectFilter, setProjectFilter] = useState<ProjectOverviewFilter>('all');
  const [showAllProjects, setShowAllProjects] = useState(false);
  const [expandedProjectId, setExpandedProjectId] = useState<string | null>(null);
  const navigate = useNavigate();
  const { showToast } = useToast();
  const loadSequence = useRef(0);

  const loadData = useCallback(async () => {
    const sequence = ++loadSequence.current;
    if (!user?.id) { setLoading(false); setProjects([]); setEois([]); return; }
    setLoading(true);
    setLoadError(false);
    try {
      const [pList, eoiList] = await Promise.all([
        StorageService.getMyProjects(user.id, { throwOnError: true }),
        StorageService.getEOIsForPI(user.id, { throwOnError: true }),
      ]);
      if (sequence !== loadSequence.current) return;
      setProjects(pList);
      setEois(eoiList);
    } catch (err: any) {
      if (sequence !== loadSequence.current) return;
      setLoadError(true);
      showToast(err.message || "Could not load your dashboard data. Please refresh.", "error");
    } finally { if (sequence === loadSequence.current) setLoading(false); }
  }, [user?.id, showToast]);

  useEffect(() => {
    loadData();
    return () => { loadSequence.current += 1; };
  }, [loadData, refreshTrigger]);

  const pendingCount = eois.filter(e => !e.status || e.status === 'pending').length;
  const filteredProjects = [...projects].filter(project =>
    projectFilter === 'published' ? project.disclosure_status === 'Published' :
    projectFilter === 'review' ? isUnderReview(project) :
    projectFilter === 'attention' ? requiresAttention(project) : true,
  ).sort((a, b) => projectLastUpdated(b) - projectLastUpdated(a));
  const visibleProjects = showAllProjects ? filteredProjects : filteredProjects.slice(0, 3);
  const focusSection = (id: string) => {
    requestAnimationFrame(() => {
      const section = document.getElementById(id);
      section?.scrollIntoView({ block: 'start', behavior: 'instant' });
      section?.focus({ preventScroll: true });
    });
  };
  const selectProjectFilter = (filter: ProjectOverviewFilter) => {
    setProjectFilter(filter);
    setShowAllProjects(false);
    focusSection('overview-projects');
  };
  const openPending = () => {
    navigate('/dashboard/messages');
  };

  if (loading) return <OverviewSkeleton />;
  if (loadError) return <div role="alert" className="rounded-2xl border border-slate-200 bg-white p-6">
    <h1 className="text-xl font-semibold text-ug-navy">Your overview could not be loaded</h1>
    <p className="mt-2 text-sm text-slate-500">Please try again to see your current disclosures and requests.</p>
    <button type="button" onClick={loadData} className="mt-4 min-h-11 rounded-xl bg-ug-navy px-5 py-3 text-sm font-semibold text-white">Try again</button>
  </div>;

  return (
    <div className="min-w-0 space-y-5 [overflow-wrap:anywhere] [&_button]:min-h-11 dark:[&_.text-ug-teal]:text-teal-300 sm:space-y-6">
      <OverviewWelcome user={user} onCreate={() => onOpenModal(null)} actionLabel={t('dashboard.newDisclosure')} />
      <OverviewMetrics projects={projects} pendingCount={pendingCount} selected={projectFilter} onSelect={selectProjectFilter} onPending={openPending} />
      <div className="grid min-w-0 grid-cols-1 items-start gap-5 xl:grid-cols-3 xl:gap-6">
      <div className="min-w-0 space-y-5 xl:col-span-2">
        <AttentionPanel projects={projects} pendingCount={pendingCount} onViewAll={() => selectProjectFilter('attention')} onPending={openPending} />
        <section id="overview-projects" tabIndex={-1} aria-label="Your recent projects" className="min-w-0 scroll-mt-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 xl:p-6">
          <div className="flex flex-wrap items-start justify-between gap-x-4">
             <SectionTitle title="Your recent projects" subtitle="Latest updates across your research portfolio." />
             <Link to="/dashboard/disclosures" className="inline-flex min-h-11 items-center text-sm font-semibold text-ug-teal">Disclosure workspace →</Link>
          </div>
          <div className="mb-4 flex flex-wrap gap-2" aria-label="Filter your projects">
            {([['all', 'All projects'], ['published', 'Published'], ['review', 'Under review'], ['attention', 'Action required']] as const).map(([filter, label]) => <button key={filter} type="button" aria-pressed={projectFilter === filter} onClick={() => { setProjectFilter(filter); setShowAllProjects(false); }} className={`min-h-11 rounded-full border px-3 py-2 text-xs font-semibold ${projectFilter === filter ? 'border-ug-navy bg-ug-navy text-white' : 'border-slate-200 text-slate-600 hover:border-ug-teal'}`}>{label}</button>)}
          </div>
          <div className={`space-y-3 ${showAllProjects ? 'max-h-[48rem] overflow-y-auto pr-1' : ''}`}>
            {filteredProjects.length === 0 ? (
              <div className="py-10 md:py-12 text-center bg-gray-50 rounded-2xl border border-dashed border-gray-200">
                 <p className="px-4 text-sm leading-relaxed text-slate-500">{projects.length === 0 ? 'Your research journey starts with your first disclosure.' : 'No projects match this status.'}</p>
                 <button type="button" onClick={() => projects.length === 0 ? onOpenModal(null) : setProjectFilter('all')} className="mt-3 min-h-11 rounded-xl px-4 py-2 text-sm font-semibold text-ug-teal">{projects.length === 0 ? t('dashboard.newDisclosure') : 'Show all projects'}</button>
              </div>
            ) : visibleProjects.map(p => {
              const isExpanded = expandedProjectId === p.id;
              const msgCount = eois.filter(e => e.project_id === p.id).length;
              const currentStageIdx = (() => {
                const s = p.disclosure_status || 'Submitted';
                if (s === 'Draft') return -1;
                if (s === 'Submitted') return 0;
                if (s === 'Pending Review') return 1;
                if (s === 'Documents Requested' || s === 'Edits Requested') return 2;
                if (s === 'Under Re-Review') return 3;
                if (s === 'Approved') return 4;
                if (s === 'Published') return 5;
                return 0;
              })();
              
              const timeline = Array.isArray(p.disclosure_timeline) ? p.disclosure_timeline : [];
              const lastAction = timeline.length > 0 ? timeline[timeline.length - 1] : null;
              const reqDocsCount = Array.isArray(p.requested_documents) ? p.requested_documents.length : 0;

              return (
                <div key={p.id} className="border border-slate-200 rounded-xl bg-white overflow-hidden">
                  {/* Summary row */}
                  <div className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                     <Link to={`/projects/${p.id}`}
                        className="flex min-w-0 flex-1 cursor-pointer items-start gap-4 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ug-teal/60"
                        aria-label={`Open project ${p.title}`}
                     >
                       <div className="hidden h-11 w-11 rounded-xl overflow-hidden bg-gray-100 shrink-0 sm:block">
                         <ImageWithFallback src={p.image_url && p.image_url.trim() !== '' ? p.image_url.split('|')[0] : ''} fallbackSrc="" className="w-full h-full object-cover" alt="" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-1.5">
                          <span className="text-[11px] md:text-xs font-bold text-ug-teal tracking-wider">{p.research_area}</span>
                          <span className="text-[11px] text-gray-400">•</span>
                          <span className="text-xs text-slate-500">{p.created_at ? new Date(p.created_at).toLocaleDateString() : 'Date unavailable'}</span>
                        </div>
                        <h3 className="break-words text-sm font-semibold text-ug-navy sm:text-base">{p.title}</h3>
                        
                        {/* Highlights & Metadata list */}
                        <div className="flex flex-wrap items-center gap-2 mt-2 text-xs font-medium text-gray-500">
                          <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full ${
                             p.disclosure_status === 'Published' ? 'bg-green-50 text-green-700' :
                             p.disclosure_status === 'Approved' ? 'bg-blue-50 text-blue-700' :
                             p.disclosure_status === 'Documents Requested' || p.disclosure_status === 'Edits Requested' ? 'bg-amber-50 text-amber-800' :
                             p.disclosure_status === 'Under Re-Review' ? 'bg-yellow-50 text-yellow-800' :
                             'bg-gray-100 text-gray-500'
                          }`}>
                            <span className="h-1.5 w-1.5 rounded-full bg-current"></span>
                            Disclosure: {p.disclosure_status || 'Submitted'}
                          </div>
                          
                          {isExpanded && <div className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border ${
                             p.status === ProjectStatus.Concept ? 'bg-gray-50 text-gray-600 border-gray-100' :
                             p.status === ProjectStatus.ProofOfConcept ? 'bg-blue-50 text-blue-700 border-blue-100' :
                             p.status === ProjectStatus.Prototype ? 'bg-purple-50 text-purple-700 border-purple-100' :
                             p.status === ProjectStatus.Validation ? 'bg-orange-50 text-orange-700 border-orange-100' :
                             p.status === ProjectStatus.Commercialization ? 'bg-teal-50 text-teal-700 border-teal-100' :
                             p.status === ProjectStatus.MarketReady ? 'bg-green-50 text-green-700 border-green-100' :
                             'bg-gray-50 text-gray-600 border-gray-100'
                          }`}>
                            Stage: {p.status}
                          </div>}
                          
                          {lastAction && isExpanded && (
                            <div className="text-gray-400 max-w-xs truncate" title={lastAction.details}>
                              Last Action: <span className="text-ug-navy">{lastAction.details}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </Link>

                     <div className="flex w-full flex-wrap items-center gap-1 justify-start sm:w-auto sm:shrink-0 sm:justify-end">
                      {/* Badge stats */}
                      {isExpanded && <div className="flex items-center gap-2">
                        {msgCount > 0 && (
                          <div className="flex items-center gap-1 bg-blue-50 text-blue-700 text-xs font-medium px-2.5 py-1 rounded-full" title="Conversation thread activity">
                            <MessageSquare size={10} />
                            {msgCount} MSG
                          </div>
                        )}
                        {reqDocsCount > 0 && (
                          <div className="flex items-center gap-1 bg-amber-50 text-amber-800 text-xs font-medium px-2.5 py-1 rounded-full" title="Requested support documents">
                            <File size={10} />
                            {reqDocsCount} DOCS
                          </div>
                        )}
                      </div>}

                      {/* Actions */}
                      <button 
                        onClick={() => setExpandedProjectId(isExpanded ? null : p.id)}
                        aria-expanded={isExpanded}
                        aria-controls={`project-workflow-${p.id}`}
                        aria-label={`Workflow status for ${p.title}`}
                        className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl p-2 transition ${isExpanded ? 'bg-teal-50 text-ug-teal' : 'bg-gray-50 text-gray-500 hover:text-ug-navy'}`}
                        title="View workflow status tracker"
                      >
                        {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </button>

                      <button 
                       onClick={() => onOpenModal(p)}
                       aria-label={`Edit ${p.title}`}
                       className="inline-flex min-h-11 min-w-11 items-center justify-center p-2 text-gray-500 hover:text-ug-teal hover:bg-gray-50 rounded-xl transition"
                       title="Edit project details"
                      >
                        <Pencil size={14} />
                      </button>

                      <button 
                         onClick={async () => {
                          if (!window.confirm("Request removal of this project? It will be hidden immediately. Final deletion may take up to 14 days.")) return;
                          try {
                            const result = await StorageService.requestProjectRemoval(p.id);
                            showToast(result.message, "success");
                           loadData();
                           onUpdate();
                         } catch (err: any) {
                           showToast(err.message || "Failed to withdraw project", "error");
                         }
                       }}
                       aria-label={`Withdraw ${p.title}`}
                       className="inline-flex min-h-11 min-w-11 items-center justify-center p-2 text-gray-500 hover:text-red-500 hover:bg-gray-50 rounded-xl transition"
                       title="Withdraw Project"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Expanded Tracker & Actions Panel */}
                  {isExpanded && (
                    <div id={`project-workflow-${p.id}`} className="max-h-[32rem] overflow-y-auto border-t border-gray-100 bg-white p-4 sm:p-6 space-y-6">
                      <div>
                        <h5 className="text-[11px] font-semibold text-ug-navy tracking-wide mb-4 flex items-center gap-2">
                          <Clock size={12} className="text-ug-teal" />
                          DISCLOSURE WORKFLOW PROGRESS TRACKER
                        </h5>
                        
                        {/* Stepper tracker */}
                          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 relative pt-2">
                          {[
                            { label: 'Submitted', desc: 'Awaiting admin intake screening' },
                            { label: 'Pending Review', desc: 'Panel evaluation in progress' },
                            { label: 'Documents Requested', desc: 'Researcher feedback/docs required' },
                            { label: 'Under Re-Review', desc: 'Revised assets under re-evaluation' },
                            { label: 'Approved', desc: 'Governance clearance completed' },
                            { label: 'Published', desc: 'Disclosed to public Hub marketplace' },
                          ].map((stage, idx) => {
                            const isCompleted = idx < currentStageIdx;
                            const isActive = idx === currentStageIdx;
                            return (
                              <div key={idx} className="flex flex-col items-start gap-2 relative">
                                <div className="flex items-center gap-2 w-full">
                                  <div className={`h-6 w-6 rounded-full flex items-center justify-center text-[11px] font-bold ${
                                    isActive ? 'bg-ug-teal text-white ring-4 ring-ug-teal/15' :
                                    isCompleted ? 'bg-ug-teal/10 text-ug-teal border border-ug-teal/30' :
                                    'bg-gray-100 text-gray-400'
                                  }`}>
                                    {isCompleted ? <Check size={10} /> : idx + 1}
                                  </div>
                                  {idx < 5 && (
                                    <div className={`hidden md:block flex-1 h-0.5 ${isCompleted ? 'bg-ug-teal/50' : 'bg-gray-100'}`}></div>
                                  )}
                                </div>
                                <div>
                                  <p className={`text-[11px] font-semibold tracking-wider ${isActive ? 'text-ug-teal' : isCompleted ? 'text-ug-navy' : 'text-gray-400'}`}>
                                    {stage.label}
                                  </p>
                                  <p className="text-[11px] text-gray-400 leading-normal mt-0.5">{stage.desc}</p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                       <Link to={disclosureWorkspacePath({ projectId: p.id, section: 'requests' })} className="inline-flex min-h-11 items-center rounded-xl border border-slate-300 px-4 text-sm font-semibold text-ug-navy">Open disclosure requests and files →</Link>

                      {/* Audit Log / Timeline section */}
                      <div className="bg-gray-50/30 p-5 rounded-2xl border border-gray-100">
                        <h6 className="text-[11px] font-extrabold text-ug-navy tracking-wide mb-3 flex items-center gap-2">
                          <Activity size={12} className="text-gray-400" />
                          PERMANENT DISCLOSURE GOVERNANCE LEDGER & AUDIT TRAIL
                        </h6>
                        {timeline.length === 0 ? (
                          <p className="text-[11px] font-medium text-gray-400 leading-normal">No entries recorded in this disclosure ledgers yet. System lifecycle transitions are registered here dynamically.</p>
                        ) : (
                          <div className="space-y-3.5 border-l-2 border-gray-100 pl-4 ml-2.5 mt-2.5">
                            {timeline.map((event: any, evIdx: number) => (
                              <div key={evIdx} className="relative">
                                <div className="absolute -left-[23px] top-1.5 h-2.5 w-2.5 rounded-full bg-ug-teal/30 border border-white"></div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-[11px] font-semibold text-ug-teal px-1.5 py-0.5 bg-ug-teal/5 rounded tracking-wider">{event.event || event.status}</span>
                                  <span className="text-[11px] text-gray-400">{new Date(event.timestamp).toLocaleString()}</span>
                                  <span className="text-[11px] text-gray-400">by {event.user_name || event.by || 'Board Administrator'}</span>
                                </div>
                                <p className="text-[11px] font-medium text-gray-600 mt-1">{event.details}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {filteredProjects.length > 3 && <button type="button" onClick={() => setShowAllProjects(value => !value)} className="mt-4 min-h-11 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-ug-teal hover:bg-slate-50">{showAllProjects ? 'Show latest 3 projects' : `View all ${filteredProjects.length} projects`}</button>}
        </section>

        <RecentActivityPanel projects={projects} />

      </div>

      <div className="grid min-w-0 gap-5 md:grid-cols-2 xl:grid-cols-1">
        {user?.id && <BookmarkedProjectsList userId={user.id} compact />}
        <OverviewDiscoveryPanel />
      </div>
      </div>
    </div>
  );
};
