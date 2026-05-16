
import React, { useState, useEffect, useCallback } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import ChatWidget from './components/ChatWidget';
import LoginModal from './components/LoginModal';
import EditProjectModal from './components/EditProjectModal';
import EditProfileModal from './components/EditProfileModal';
import ProjectPreviewModal from './components/ProjectPreviewModal';
import CertPreviewModal from './components/CertPreviewModal';
import CertificationImage from './components/CertificationImage';
import InboxModal from './components/InboxModal';
import { PORTFOLIO_DATA } from './constants';
import { ContactSubmission, Project, PortfolioData, Certification, SectionVisibility } from './types';

// ─── Toast notification system ───────────────────────────────────────────────
type ToastType = 'success' | 'error' | 'info';
interface Toast { id: string; message: string; type: ToastType; }

const ToastContainer: React.FC<{ toasts: Toast[]; onDismiss: (id: string) => void }> = ({ toasts, onDismiss }) => (
  <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[999] flex flex-col gap-3 items-center pointer-events-none">
    {toasts.map(t => (
      <div
        key={t.id}
        onClick={() => onDismiss(t.id)}
        className={`pointer-events-auto flex items-center gap-3 px-6 py-4 rounded-2xl shadow-2xl border text-sm font-bold tracking-wide cursor-pointer transition-all animate-in slide-in-from-bottom-4 duration-300
          ${t.type === 'success' ? 'bg-emerald-900/90 border-emerald-500/40 text-emerald-300' :
            t.type === 'error'   ? 'bg-red-900/90 border-red-500/40 text-red-300' :
                                   'bg-gray-900/90 border-white/10 text-gray-300'}`}
      >
        {t.type === 'success' && <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7"/></svg>}
        {t.type === 'error'   && <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12"/></svg>}
        {t.type === 'info'    && <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 16h-1v-4h-1m1-4h.01"/></svg>}
        <span>{t.message}</span>
      </div>
    ))}
  </div>
);

const LOCAL_PORTFOLIO_KEY = 'pp_data_analyst_portfolio_v1';
const LOCAL_PORTFOLIO_VERSION = 'v3'; // bump this to bust stale localStorage
const LOCAL_MESSAGES_KEY = 'pp_contact_messages_v1';
const LOCAL_BIN_KEY = 'pp_binned_messages_v1';
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

const apiUrl = (path: string) => `${API_BASE_URL}${path}`;

const apiRequest = async <T,>(path: string, options: RequestInit = {}): Promise<T> => {
  const headers = new Headers(options.headers);

  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(apiUrl(path), {
    ...options,
    headers,
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;

    try {
      const errorBody = await response.json();
      message = errorBody?.message || message;
    } catch {
      // Keep the status-based message when the server returns non-JSON errors.
    }

    throw new Error(message);
  }

  return response.json() as Promise<T>;
};

const createLocalId = () => {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }

  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

const readLocalPortfolioData = (): PortfolioData => {
  try {
    // Bust stale cache when version changes
    const savedVersion = localStorage.getItem('pp_portfolio_version');
    if (savedVersion !== LOCAL_PORTFOLIO_VERSION) {
      localStorage.removeItem(LOCAL_PORTFOLIO_KEY);
      localStorage.setItem('pp_portfolio_version', LOCAL_PORTFOLIO_VERSION);
      return PORTFOLIO_DATA;
    }
    const saved = localStorage.getItem(LOCAL_PORTFOLIO_KEY);
    if (!saved) return PORTFOLIO_DATA;
    const parsed: PortfolioData = JSON.parse(saved);

    // Deep-merge: saved data wins for scalar fields, but fall back to
    // PORTFOLIO_DATA defaults for any array/object fields that are missing
    // or empty so new default content (like certifications) always shows.
    return {
      ...PORTFOLIO_DATA,
      ...parsed,
      // For certifications: if saved array is empty or missing, use defaults
      certifications: (parsed.certifications && parsed.certifications.length > 0)
        ? parsed.certifications.map(cert => ({
            ...cert,
            // If a saved cert has no badgeUrl, patch it from the matching default
            badgeUrl: cert.badgeUrl && cert.badgeUrl.trim() !== ''
              ? cert.badgeUrl
              : (PORTFOLIO_DATA.certifications?.find(d => d.id === cert.id)?.badgeUrl || cert.badgeUrl)
          }))
        : PORTFOLIO_DATA.certifications,
      // Merge sectionVisibility so new keys always have defaults
      sectionVisibility: {
        ...PORTFOLIO_DATA.sectionVisibility,
        ...(parsed.sectionVisibility || {}),
      } as PortfolioData['sectionVisibility'],
    };
  } catch {
    return PORTFOLIO_DATA;
  }
};

const readLocalBinnedMessages = (): ContactSubmission[] => {
  try {
    const raw = localStorage.getItem(LOCAL_BIN_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeLocalBinnedMessages = (messages: ContactSubmission[]) => {
  localStorage.setItem(LOCAL_BIN_KEY, JSON.stringify(messages));
};

const normalizeMessages = (messages: Partial<ContactSubmission>[]): ContactSubmission[] =>
  messages
    .filter((item) => item && item.name && item.email && item.message)
    .map((item) => ({
      _id: item._id || createLocalId(),
      name: item.name || '',
      email: item.email || '',
      message: item.message || '',
      createdAt: item.createdAt || new Date().toISOString(),
      isBinned: Boolean(item.isBinned),
      binnedAt: item.binnedAt || null,
    }));

const readLocalMessages = (): ContactSubmission[] => {
  try {
    const raw = localStorage.getItem(LOCAL_MESSAGES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    const currentMessages = Array.isArray(parsed) ? normalizeMessages(parsed) : [];
    const legacyBinned = readLocalBinnedMessages().map((message) => ({
      ...message,
      isBinned: true,
      binnedAt: message.binnedAt || message.createdAt,
    }));

    return mergeMessages(currentMessages, legacyBinned);
  } catch {
    return readLocalBinnedMessages();
  }
};

const writeLocalMessages = (messages: ContactSubmission[]) => {
  const normalizedMessages = normalizeMessages(messages);
  localStorage.setItem(LOCAL_MESSAGES_KEY, JSON.stringify(normalizedMessages));
  writeLocalBinnedMessages(normalizedMessages.filter((item) => item.isBinned));
};

const mergeMessages = (...messageGroups: ContactSubmission[][]) => {
  const merged = new Map<string, ContactSubmission>();

  messageGroups.flat().forEach((item) => {
    if (item?._id) {
      merged.set(item._id, item);
    }
  });

  return Array.from(merged.values());
};

const splitMessageBuckets = (messages: ContactSubmission[]) => {
  const byCreatedAt = (a: ContactSubmission, b: ContactSubmission) =>
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();

  const byBinnedAt = (a: ContactSubmission, b: ContactSubmission) => {
    const aTime = new Date(a.binnedAt || a.createdAt).getTime();
    const bTime = new Date(b.binnedAt || b.createdAt).getTime();
    return bTime - aTime;
  };

  return {
    inbox: messages.filter((item) => !item.isBinned).sort(byCreatedAt),
    bin: messages.filter((item) => item.isBinned).sort(byBinnedAt),
  };
};

const parseFilterTags = (filterTag: string) =>
  filterTag
    .split(',')
    .map((tag) => tag.trim().toUpperCase())
    .filter((tag) => tag !== '');

const normalizeProjectCategory = (category: { name: string; filterTag: string }) => {
  const tags = parseFilterTags(category.filterTag || category.name);

  return {
    ...category,
    filterTag: tags.join(', ') || category.name
  };
};

const getDefaultProjectTag = (categoryName: string, filterTag: string) => {
  const tags = parseFilterTags(filterTag);
  const firstIncludedTag = tags.find((tag) => !tag.startsWith('!'));
  if (firstIncludedTag) return firstIncludedTag;

  return categoryName || true;
};

const ProjectCard: React.FC<{
  project: Project;
  isAdmin: boolean;
  onEdit: (p: Project) => void;
  onPreview: (p: Project) => void;
  onDelete?: (p: Project) => void;
}> = ({ project, isAdmin, onEdit, onPreview, onDelete }) => {
  const ensureAbsoluteUrl = (url?: string) => {
    if (!url || url === '#') return '#';
    if (/^(https?:\/\/|mailto:|tel:)/i.test(url)) return url;
    return `https://${url}`;
  };

  const hasDemo = project.links.demo && project.links.demo !== '#';

  return (
    <div className="group relative bg-white/[0.02] rounded-[2rem] overflow-hidden border border-white/[0.05] transition-all duration-500 flex flex-col h-full bento-card glass inner-glow">
      {isAdmin && (
        <div className="absolute top-6 right-6 z-40 flex gap-2">
          {onDelete && (
            <button
              onClick={(e) => { e.stopPropagation(); onDelete(project); }}
              className="bg-red-600 hover:bg-red-500 text-white p-2 rounded-full shadow-2xl border border-white/20 transition-colors"
              title="Delete Project"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          )}
          <button
            onClick={(e) => { e.stopPropagation(); onEdit(project); }}
            className="bg-blue-600 text-white px-4 py-2 rounded-full text-[9px] font-black uppercase tracking-wider shadow-2xl border border-white/20"
          >
            Edit
          </button>
        </div>
      )}

      <div
        className="relative aspect-[16/10] overflow-hidden bg-black cursor-pointer"
        onClick={() => onPreview(project)}
      >
        {project.videoUrl && project.videoUrl.trim() !== '' ? (
          <video
            src={project.videoUrl}
            className="w-full h-full object-cover transition-all duration-1000 ease-in-out group-hover:scale-110 group-hover:rotate-1"
            autoPlay
            loop
            muted
            playsInline
          />
        ) : (
          <img
            src={project.imageUrls[0] || 'https://via.placeholder.com/800x600'}
            alt={project.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover transition-all duration-1000 ease-in-out group-hover:scale-110 group-hover:rotate-1"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent opacity-60"></div>
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-500 bg-blue-600/10 backdrop-blur-[2px]">
          <div className="w-14 h-14 rounded-full bg-white flex items-center justify-center text-black shadow-2xl transform scale-75 group-hover:scale-100 transition-transform duration-500">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
          </div>
        </div>
      </div>

      <div className="p-8 md:p-10 flex-1 flex flex-col">
        <div className="flex flex-wrap gap-2 mb-6">
          {project.tags.slice(0, 3).map(tag => (
            <span key={tag} className="text-[8px] font-black uppercase tracking-widest px-3 py-1.5 bg-white/5 rounded-full text-blue-400 border border-white/5">{tag}</span>
          ))}
        </div>
        <h3 className="text-2xl font-heading font-bold mb-3 text-white tracking-tight group-hover:text-blue-400 transition-colors leading-tight">{project.title}</h3>
        <p className="text-gray-500 text-xs leading-relaxed mb-8 line-clamp-3 font-light opacity-80">{project.description}</p>

        <div className="mt-auto flex items-center justify-between border-t border-white/5 pt-6">
          <button
            onClick={() => onPreview(project)}
            className="text-[9px] font-black uppercase tracking-[0.4em] flex items-center gap-4 text-gray-500 hover:text-white transition-all group/btn"
          >
            <span>View</span>
            <div className="h-[1px] w-8 bg-white/10 group-hover/btn:w-14 group-hover/btn:bg-blue-500 transition-all duration-500"></div>
          </button>

          {hasDemo && (
            <a
              href={ensureAbsoluteUrl(project.links.demo)}
              target="_blank"
              rel="noopener noreferrer"
              className="p-3 bg-white/5 border border-white/10 rounded-2xl text-gray-500 hover:text-white hover:bg-blue-600/20 hover:border-blue-500/50 transition-all"
              onClick={(e) => e.stopPropagation()}
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
          )}
        </div>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [isAdmin, setIsAdmin] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [showProfileEdit, setShowProfileEdit] = useState(false);
  const [showInbox, setShowInbox] = useState(false);
  const [inboxView, setInboxView] = useState<'inbox' | 'bin'>('inbox');
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [previewProject, setPreviewProject] = useState<Project | null>(null);
  const [previewCert, setPreviewCert] = useState<Certification | null>(null);
  const [isAddingProject, setIsAddingProject] = useState<boolean | string>(false);
  const [data, setData] = useState<PortfolioData>(PORTFOLIO_DATA);
  const [inboxMessages, setInboxMessages] = useState<ContactSubmission[]>([]);
  const [binnedMessages, setBinnedMessages] = useState<ContactSubmission[]>([]);
  const [inboxLoading, setInboxLoading] = useState(false);
  const [inboxError, setInboxError] = useState('');
  const [actingMessageId, setActingMessageId] = useState<string | null>(null);

  // ── Toast ──────────────────────────────────────────────────────────────────
  const [toasts, setToasts] = useState<Toast[]>([]);
  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000);
  }, []);
  const dismissToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);
  const contactLinks = data.contactCategories !== undefined
    ? data.contactCategories
    : [
        { id: 'github', label: 'GitHub', value: data.socials.github },
        { id: 'linkedin', label: 'LinkedIn', value: data.socials.linkedin },
        { id: 'behance', label: 'Behance', value: data.socials.behance },
        { id: 'dribbble', label: 'Dribbble', value: data.socials.dribbble }
      ].filter((item) => item.value && item.value !== '#');

  const refreshMessageBuckets = (messages = readLocalMessages()) => {
    const buckets = splitMessageBuckets(messages);
    setInboxMessages(buckets.inbox);
    setBinnedMessages(buckets.bin);
    writeLocalMessages(messages);
  };

  useEffect(() => {
    const localData = readLocalPortfolioData();
    setData(localData);

    apiRequest<PortfolioData>('/api/portfolio')
      .then((remoteData) => {
        // Merge remote data the same way so new default fields are preserved
        const merged: PortfolioData = {
          ...PORTFOLIO_DATA,
          ...remoteData,
          certifications: (remoteData.certifications && remoteData.certifications.length > 0)
            ? remoteData.certifications.map(cert => ({
                ...cert,
                badgeUrl: cert.badgeUrl && cert.badgeUrl.trim() !== ''
                  ? cert.badgeUrl
                  : (PORTFOLIO_DATA.certifications?.find(d => d.id === cert.id)?.badgeUrl || cert.badgeUrl)
              }))
            : PORTFOLIO_DATA.certifications,
          sectionVisibility: {
            ...PORTFOLIO_DATA.sectionVisibility,
            ...(remoteData.sectionVisibility || {}),
          } as PortfolioData['sectionVisibility'],
        };
        setData(merged);
        localStorage.setItem(LOCAL_PORTFOLIO_KEY, JSON.stringify(merged));
      })
      .catch((error) => {
        console.warn('Portfolio API unavailable, using local data:', error);
      });

    const adminSession = localStorage.getItem('pp_admin');
    if (adminSession === 'true') setIsAdmin(true);
  }, []);

  useEffect(() => {
    if (!isAdmin) {
      setShowInbox(false);
      setInboxView('inbox');
      setInboxError('');
      return;
    }

    loadInboxMessages(false);
  }, [isAdmin]);

  const loadInboxMessages = async (showError = true) => {
    setInboxLoading(true);
    if (showError) {
      setInboxError('');
    }

    try {
      const [remoteInbox, remoteBin] = await Promise.all([
        apiRequest<ContactSubmission[]>('/api/contact'),
        apiRequest<ContactSubmission[]>('/api/contact/bin')
      ]);
      refreshMessageBuckets(mergeMessages(normalizeMessages(remoteInbox), normalizeMessages(remoteBin)));
      setInboxError('');
    } catch (error) {
      console.warn('Contact API unavailable, using local inbox:', error);
      refreshMessageBuckets();
      if (showError) {
        setInboxError('MongoDB inbox is unavailable; showing saved local messages.');
      }
    } finally {
      setInboxLoading(false);
    }
  };

  const handleMoveToBin = async (messageId: string) => {
    const confirmed = window.confirm('Move this message to bin?');
    if (!confirmed) return;

    const messageToMove = inboxMessages.find((item) => item._id === messageId);
    if (!messageToMove) return;
    const optimisticBinnedMessage: ContactSubmission = {
      ...messageToMove,
      isBinned: true,
      binnedAt: new Date().toISOString(),
    };

    setActingMessageId(messageId);
    setInboxError('');
    try {
      const currentMessages = readLocalMessages();
      const updatedMessages = currentMessages.some((item) => item._id === messageId)
        ? currentMessages.map((item) => item._id === messageId ? optimisticBinnedMessage : item)
        : [optimisticBinnedMessage, ...currentMessages];

      refreshMessageBuckets(updatedMessages);
      setInboxView('bin');

      const response = await apiRequest<{ item: ContactSubmission }>(`/api/contact/${messageId}/bin`, {
        method: 'PATCH',
      });
      const syncedMessages = readLocalMessages().map((item) =>
        item._id === messageId ? response.item : item
      );
      refreshMessageBuckets(syncedMessages);
    } catch (error) {
      console.error('Inbox move-to-bin error:', error);
      setInboxError('Moved locally, but MongoDB did not update.');
    } finally {
      setActingMessageId(null);
    }
  };

  const handleRestoreInboxMessage = async (messageId: string) => {
    const messageToRestore = binnedMessages.find((item) => item._id === messageId);
    if (!messageToRestore) return;

    setActingMessageId(messageId);
    setInboxError('');

    try {
      const restoredMessage: ContactSubmission = {
        ...messageToRestore,
        isBinned: false,
        binnedAt: null,
      };
      const updatedMessages = readLocalMessages().map((item) =>
        item._id === messageId ? restoredMessage : item
      );
      refreshMessageBuckets(updatedMessages);

      const response = await apiRequest<{ item: ContactSubmission }>(`/api/contact/${messageId}/restore`, {
        method: 'PATCH',
      });
      const syncedMessages = readLocalMessages().map((item) =>
        item._id === messageId ? response.item : item
      );
      refreshMessageBuckets(syncedMessages);
    } catch (error) {
      console.error('Inbox restore error:', error);
      setInboxError('Restored locally, but MongoDB did not update.');
    } finally {
      setActingMessageId(null);
    }
  };

  const handleDeleteForever = async (messageId: string) => {
    const confirmed = window.confirm('Delete only this message permanently?');
    if (!confirmed) return;

    setActingMessageId(messageId);
    setInboxError('');

    try {
      refreshMessageBuckets(readLocalMessages().filter((item) => item._id !== messageId));
      await apiRequest<{ message: string }>(`/api/contact/${messageId}`, {
        method: 'DELETE',
      });
    } catch (error) {
      console.error('Inbox permanent delete error:', error);
      setInboxError('Deleted locally, but MongoDB did not update.');
    } finally {
      setActingMessageId(null);
    }
  };

  const handleLogin = (password: string) => {
    const storedPassword = localStorage.getItem('pp_admin_key') || 'admin123';
    if (password === storedPassword) {
      setIsAdmin(true);
      setShowLogin(false);
      localStorage.setItem('pp_admin', 'true');
      return true;
    }
    return false;
  };

  const handleLogout = () => {
    setIsAdmin(false);
    localStorage.removeItem('pp_admin');
  };

  const persistData = (newData: PortfolioData) => {
    setData(newData);
    try {
      localStorage.setItem(LOCAL_PORTFOLIO_KEY, JSON.stringify(newData));
    } catch (error) {
      console.warn('Local portfolio cache failed; continuing with remote save:', error);
    }

    apiRequest<PortfolioData>('/api/portfolio', {
      method: 'PUT',
      body: JSON.stringify(newData),
    })
      .then((remoteData) => {
        setData(remoteData);
        try {
          localStorage.setItem(LOCAL_PORTFOLIO_KEY, JSON.stringify(remoteData));
        } catch (error) {
          console.warn('Local portfolio cache failed after remote save:', error);
        }
      })
      .catch((error) => {
        console.warn('Portfolio API save failed; changes remain local:', error);
      });
  };

  const handleSaveProject = (updatedProject: Project) => {
    if (isAddingProject) {
      persistData({ ...data, projects: [...data.projects, updatedProject] });
      setIsAddingProject(false);
    } else {
      const newProjects = data.projects.map(p => p.id === updatedProject.id ? updatedProject : p);
      persistData({ ...data, projects: newProjects });
      setEditingProject(null);
    }
  };

  const handleDeleteProject = (projectToDelete: Project) => {
    if (window.confirm("Are you sure you want to delete this project?")) {
      persistData({ ...data, projects: data.projects.filter(p => p.id !== projectToDelete.id) });
      showToast('Project deleted.', 'info');
    }
  };

  const renderWorkGrid = (projects: Project[], title: string, filterTag: string) => (
    <div className="mb-32 last:mb-0">
      <div className="flex items-center gap-8 mb-12">
        <h3 className="text-sm font-heading font-bold text-white/30 tracking-[0.5em] uppercase">{title}</h3>
        <div className="h-[1px] flex-1 bg-gradient-to-r from-white/10 to-transparent"></div>
        {isAdmin && (
          <button onClick={() => {
            const defaultTag = getDefaultProjectTag(title, filterTag);
            setIsAddingProject(defaultTag);
          }} className="px-6 py-2.5 glass text-gray-400 hover:text-white text-[9px] font-black uppercase tracking-widest rounded-full border border-blue-500/20 shadow-xl transition-all">+ New Entry</button>
        )}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
        {projects.map((p) => (
          <ProjectCard key={p.id} project={p} isAdmin={isAdmin} onEdit={setEditingProject} onPreview={setPreviewProject} onDelete={handleDeleteProject} />
        ))}
      </div>
    </div>
  );

  const handleContactSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);
    const name = formData.get('name') as string;
    const email = formData.get('email') as string;
    const message = formData.get('message') as string;

    if (!name || !email || !message) {
      showToast('Please fill in all fields.', 'error');
      return;
    }

    try {
      let savedInMongo = true;
      let newMessage: ContactSubmission;

      try {
        newMessage = await apiRequest<ContactSubmission>('/api/contact', {
          method: 'POST',
          body: JSON.stringify({ name, email, message }),
        });
      } catch (apiError) {
        console.warn('Contact API save failed; storing locally:', apiError);
        savedInMongo = false;
        newMessage = {
          _id: createLocalId(),
          name,
          email,
          message,
          createdAt: new Date().toISOString(),
          isBinned: false,
          binnedAt: null,
        };
      }

      const updatedMessages = [newMessage, ...readLocalMessages()];
      writeLocalMessages(updatedMessages);

      if (isAdmin) {
        refreshMessageBuckets(updatedMessages);
      }

      showToast(savedInMongo ? 'Message sent successfully!' : 'Saved locally — backend unavailable.', savedInMongo ? 'success' : 'info');
      form.reset();
    } catch (error) {
      console.error("Contact storage error:", error);
      showToast('Failed to save your message. Please try again.', 'error');
    }
  };

  const sectionVisible = (key: keyof SectionVisibility): boolean => {
    const vis = data.sectionVisibility;
    if (!vis) return true;
    return vis[key] !== false;
  };

  return (
    <div className="min-h-screen bg-[#030304] text-white selection:bg-blue-600 pb-32">
      <Navbar
        isAdmin={isAdmin}
        onLogout={handleLogout}
        onLoginClick={() => setShowLogin(true)}
        onEditProfile={() => setShowProfileEdit(true)}
        onInboxOpen={() => setShowInbox(true)}
        inboxCount={inboxMessages.length}
        resumeUrl={data.resumeUrl}
      />

      <main className="max-w-[1440px] mx-auto px-6 md:px-12">
        <Hero isAdmin={isAdmin} onEdit={() => setShowProfileEdit(true)} data={data} />

        {/* REFINED BENTO GRID ABOUT SECTION - 4/8 4/4/4 Pattern */}
        {sectionVisible('about') && (
        <section id="about" className="py-24 scroll-mt-32">
          <div className="grid lg:grid-cols-12 lg:grid-rows-2 gap-6 max-w-7xl mx-auto">

            {/* Box 1: Profile Image - Left Column */}
            <div className="lg:col-span-4 lg:row-span-2 glass rounded-[3rem] overflow-hidden relative min-h-[450px] bento-card shadow-2xl border-white/10">
              <img
                src={data.profileImage}
                alt={data.name}
                className="w-full h-full object-cover grayscale brightness-75 hover:grayscale-0 hover:brightness-100 transition-all duration-1000"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent"></div>
              <div className="absolute bottom-10 left-10">
                <p className="label-luxury text-blue-500 mb-2 text-[8px] tracking-[0.5em]">Analyst</p>
                <p className="text-3xl font-bold text-white tracking-tighter font-heading leading-none">{data.name}</p>
                <div className="h-[2px] w-8 bg-blue-500 mt-4 opacity-80"></div>
              </div>
            </div>

            {/* Box 2: Profile Summary - Top Right Wide Box */}
            <div className="lg:col-span-8 lg:row-span-1 glass rounded-[3rem] p-10 md:p-16 flex flex-col justify-center relative overflow-hidden bento-card border-white/10 group">
              <div className="absolute -top-10 -right-10 text-[12rem] font-black text-white/[0.01] pointer-events-none select-none font-heading group-hover:text-blue-500/[0.03] transition-all duration-1000 uppercase">Data</div>
              <div className="relative z-10">
                <span className="text-[12px] font-black uppercase tracking-[0.6em] text-blue-500 mb-8 block">Analyst Summary</span>
                <p className="text-gray-300 text-lg md:text-2xl leading-relaxed font-light max-w-4xl tracking-tight opacity-90">
                  {data.about}
                </p>
              </div>
            </div>

            {/* Box 3: Analytics Years - Bottom Row Left */}
            <div className="lg:col-span-4 lg:row-span-1 glass rounded-[3rem] p-10 md:p-14 flex items-center bento-card border-white/10 hover:border-blue-500/30 transition-all group">
              <div className="flex flex-col">
                <div className="text-6xl md:text-7xl font-heading font-bold text-blue-500 leading-none tracking-tighter group-hover:scale-110 transition-transform duration-500 origin-left">{data.yearsExperience}</div>
                <div className="label-luxury opacity-40 text-[9px] mt-4 tracking-[0.5em]">{data.yearsExperienceLabel || 'Analytics Years'}</div>
              </div>
            </div>

            {/* Box 4: Case Study Count - Bottom Row Right */}
            <div className="lg:col-span-4 lg:row-span-1 glass rounded-[3rem] p-10 md:p-14 flex items-center bento-card border-white/10 hover:border-white/20 transition-all group">
              <div className="flex flex-col">
                <div className="text-6xl md:text-7xl font-heading font-bold text-white leading-none tracking-tighter group-hover:scale-110 transition-transform duration-500 origin-left">{data.projects.length}</div>
                <div className="label-luxury text-emerald-500/60 mt-4 text-[9px] tracking-[0.5em]">Case Study Count</div>
              </div>
            </div>

          </div>
        </section>
        )}

        {/* WORK SECTION */}
        {sectionVisible('projects') && (
        <section id="projects" className="py-24 scroll-mt-32">
          <div className="mb-20 flex flex-col lg:flex-row lg:items-end justify-between gap-12">
            <div className="max-w-2xl">
              <p className="label-luxury text-blue-500 mb-6 tracking-[1em] text-[10px]">Selected Analysis</p>
              <h2 className="text-5xl md:text-7xl font-heading font-bold tracking-tighter text-white leading-[0.9] mb-6">Case Studies<span className="text-blue-500">.</span></h2>
              <div className="w-20 h-[2px] bg-blue-500/30"></div>
            </div>
          </div>

          {(() => {
            const fallbackCategories = [
              { name: "Dashboard Projects", filterTag: "Dashboard" },
              { name: "Analytics Projects", filterTag: "Analytics" },
              { name: "Automation Projects", filterTag: "Automation" }
            ];
            const configuredCategories = (data.projectCategories !== undefined ? data.projectCategories : fallbackCategories)
              .map(normalizeProjectCategory);

            return configuredCategories.map((cat, idx) => {
              const effectiveFilterTag = (cat.filterTag && cat.filterTag.trim()) || cat.name;
              const filterTags = parseFilterTags(effectiveFilterTag);
              const includedTags = filterTags.filter(t => !t.startsWith('!'));
              const excludedTags = filterTags.filter(t => t.startsWith('!')).map(t => t.substring(1));

              const matchingProjects = data.projects.filter(p => {
                if (filterTags.length === 0) return false;

                const pTags = p.tags.map(t => t.toUpperCase());

                let matchesIncludes = includedTags.length === 0;
                if (includedTags.length > 0) {
                  matchesIncludes = includedTags.some(inc => pTags.some(pt => pt.includes(inc)));
                }

                let matchesExcludes = true;
                if (excludedTags.length > 0) {
                  matchesExcludes = !excludedTags.some(exc => pTags.some(pt => pt.includes(exc)));
                }

                return matchesIncludes && matchesExcludes;
              });

              if (matchingProjects.length === 0 && !isAdmin) return null; // Only show empty categories to admin

              return (
                <React.Fragment key={`cat-${idx}`}>
                  {renderWorkGrid(matchingProjects, cat.name, effectiveFilterTag)}
                </React.Fragment>
              );
            });
          })()}
        </section>
        )}

        {/* TIMELINE SECTION */}
        {sectionVisible('experience') && (
        <section id="experience" className="py-24 scroll-mt-32">
          <div className="max-w-5xl mx-auto">
            <div className="mb-20 text-center">
              <p className="label-luxury text-blue-500 mb-6 text-[12px] tracking-[0.8em]">Professional Timeline</p>
              <h2 className="text-5xl md:text-7xl font-heading font-bold tracking-tight text-white mb-4">Experience</h2>
            </div>
            <div className="space-y-10">
              {data.experience.map((exp, idx) => (
                <div key={idx} className="group glass p-10 md:p-16 rounded-[3.5rem] border-white/5 bento-card hover:border-blue-500/20 transition-all duration-700">
                  <div className="flex flex-col md:flex-row gap-12 justify-between">
                    <div className="max-w-md">
                      <p className="label-luxury text-blue-500 mb-5 text-[12px] tracking-[0.5em]">{exp.period}</p>
                      <h3 className="text-3xl md:text-5xl font-heading font-bold text-white mb-4 tracking-tight leading-tight group-hover:text-blue-400 transition-colors">{exp.role}</h3>
                      <p className="label-luxury opacity-40 text-[11px] tracking-[0.4em]">{exp.company}</p>
                    </div>
                    <div className="flex-1 max-w-xl">
                      <ul className="space-y-6">
                        {exp.description.map((d, i) => (
                          <li key={i} className="text-gray-400 text-sm md:text-xl leading-relaxed flex items-start gap-6 opacity-80 group-hover:opacity-100 transition-opacity">
                            <span className="mt-3.5 w-2 h-2 rounded-full bg-blue-600 flex-shrink-0 shadow-[0_0_10px_rgba(59,130,246,0.5)]"></span>
                            {d}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
        )}

        {/* SKILLS SECTION */}
        {sectionVisible('skills') && (
        <section id="skills" className="py-24 scroll-mt-32">
          <div className="mb-16 flex items-center gap-12">
            <h2 className="text-5xl md:text-7xl font-heading font-bold tracking-tighter text-white">Expertise.</h2>
            <div className="h-[1px] flex-1 bg-gradient-to-r from-white/10 to-transparent"></div>
          </div>
          <div className="grid sm:grid-cols-2 gap-8">
            {data.skills.map((skill, idx) => (
              <div key={idx} className="glass p-10 md:p-14 rounded-[3rem] bento-card border-white/10 hover:border-emerald-500/20">
                <h3 className="label-luxury mb-10 block opacity-40 text-[10px] tracking-[0.6em] text-emerald-400">{skill.category}</h3>
                <div className="flex flex-wrap gap-4">
                  {skill.items.map(s => (
                    <span key={s} className="text-[12px] bg-white/[0.03] px-6 py-3 rounded-2xl text-gray-500 border border-white/5 hover:border-blue-500/40 hover:text-white transition-all font-black uppercase tracking-widest cursor-pointer">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
        )}

        {/* CERTIFICATIONS SECTION */}
        {sectionVisible('certifications') && (data.certifications || []).length > 0 && (
        <section id="certifications" className="py-24 scroll-mt-32">
          <div className="mb-16 flex items-center gap-12">
            <div>
              <p className="label-luxury text-blue-500 mb-4 tracking-[1em] text-[10px]">Credentials</p>
              <h2 className="text-5xl md:text-7xl font-heading font-bold tracking-tighter text-white">Certifications<span className="text-blue-500">.</span></h2>
            </div>
            <div className="h-[1px] flex-1 bg-gradient-to-r from-white/10 to-transparent"></div>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {(data.certifications || []).map((cert) => {
              const hasLink = cert.credentialUrl && cert.credentialUrl !== '#';
              return (
                <div key={cert.id} className="group glass rounded-[2.5rem] bento-card border-white/10 hover:border-blue-500/30 transition-all duration-500 flex flex-col overflow-hidden cursor-pointer" onClick={() => setPreviewCert(cert)}>
                  {/* Banner image */}
                  <div className="relative w-full overflow-hidden bg-[#0a0f1e]" style={{ paddingBottom: '56.25%' }}>
                    <CertificationImage cert={cert} mediaClassName="transition-transform duration-700 group-hover:scale-105" />
                    {/* Gradient overlay — sits above image, below hover arrow */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/5 to-transparent pointer-events-none" style={{ zIndex: 1 }}></div>
                    {/* Hover arrow */}
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-500 bg-blue-600/10 backdrop-blur-[2px]" style={{ zIndex: 2 }}>
                      <div className="w-14 h-14 rounded-full bg-white flex items-center justify-center text-black shadow-2xl transform scale-75 group-hover:scale-100 transition-transform duration-500">
                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                        </svg>
                      </div>
                    </div>
                  </div>

                  {/* Content — title + issuer + date + link */}
                  <div className="p-6 flex flex-col gap-3 flex-1">
                    <div>
                      <p className="text-[8px] font-black uppercase tracking-[0.4em] text-blue-400 mb-1">{cert.issuer}</p>
                      <h3 className="text-white font-heading font-bold text-base leading-snug group-hover:text-blue-400 transition-colors">
                        {cert.title}
                      </h3>
                      <p className="text-white/30 text-[9px] font-mono mt-1">{cert.date}</p>
                    </div>
                    {hasLink && (
                      <a
                        href={cert.credentialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="mt-auto text-[9px] font-black uppercase tracking-[0.4em] flex items-center gap-3 text-gray-500 hover:text-white transition-all group/btn"
                      >
                        <span>View Credential</span>
                        <div className="h-[1px] w-6 bg-white/10 group-hover/btn:w-10 group-hover/btn:bg-blue-500 transition-all duration-500"></div>
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
        )}

        {/* CONTACT SECTION */}
        {sectionVisible('contact') && (
        <section id="contact" className="py-24 scroll-mt-32">
          <div className="max-w-4xl mx-auto">
            <div className="glass rounded-[3.5rem] p-12 md:p-20 overflow-hidden relative border-white/10 shadow-[0_50px_100px_-20px_rgba(0,0,0,0.8)]">
              <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-600/10 rounded-full blur-[100px] pointer-events-none animate-pulse"></div>

              <div className="text-center mb-16 relative z-10">
                <p className="label-luxury text-blue-500 mb-6 text-[11px] tracking-[1em]">Contact</p>
                <h2 className="text-5xl md:text-8xl font-heading font-bold tracking-tight text-white mb-4 leading-[0.85]">
                  Start<br />
                  <span className="text-gradient">Analysis.</span>
                </h2>
              </div>

              <div className="grid lg:grid-cols-1 gap-14 relative z-10">
                <form onSubmit={handleContactSubmit} className="space-y-6">
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="group space-y-3">
                      <label className="label-luxury ml-1 opacity-20 text-[8px] tracking-[0.4em]">Name</label>
                      <input name="name" type="text" className="w-full bg-white/[0.02] border border-white/10 rounded-2xl px-6 py-5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500/50 transition-all placeholder:text-gray-700" placeholder="Your Name" required />
                    </div>
                    <div className="group space-y-3">
                      <label className="label-luxury ml-1 opacity-20 text-[8px] tracking-[0.4em]">Email</label>
                      <input name="email" type="email" className="w-full bg-white/[0.02] border border-white/10 rounded-2xl px-6 py-5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500/50 transition-all placeholder:text-gray-700" placeholder="Email Address" required />
                    </div>
                  </div>
                  <div className="group space-y-3">
                    <label className="label-luxury ml-1 opacity-20 text-[8px] tracking-[0.4em]">Message</label>
                    <textarea name="message" rows={5} className="w-full bg-white/[0.02] border border-white/10 rounded-2xl px-6 py-5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500/50 transition-all resize-none placeholder:text-gray-700" placeholder="What data problem can I help with?" required></textarea>
                  </div>
                  <button type="submit" className="w-full py-7 bg-white text-black font-black text-[11px] uppercase tracking-[0.8em] rounded-2xl hover:bg-blue-600 hover:text-white transition-all shadow-2xl active:scale-95 duration-500">
                    Send Message
                  </button>
                </form>

                <div className="flex flex-col md:flex-row items-center justify-center gap-12 pt-10 border-t border-white/5 opacity-60">
                  <a href={`mailto:${data.email}`} className="text-gray-400 text-sm font-light hover:text-blue-400 transition-all tracking-tight underline decoration-white/10 underline-offset-8">{data.email}</a>
                  <a href={`tel:${data.phone}`} className="text-gray-400 text-sm font-light hover:text-blue-400 transition-all tracking-tight underline decoration-white/10 underline-offset-8">{data.phone}</a>
                </div>
              </div>
            </div>
          </div>
        </section>
        )}
      </main>

      <footer className="py-24 border-t border-white/[0.02] px-10">
        <div className="max-w-[1440px] mx-auto flex flex-col md:flex-row justify-between items-center gap-12">
          <p className="label-luxury opacity-30 text-[9px] tracking-[0.6em]">{data.name.toUpperCase()} - ANALYTICS PORTFOLIO 2026</p>
          <div className="flex gap-10">
            {contactLinks.map((link) => (
              <a key={link.id} href={link.value} className="label-luxury text-[8px] hover:text-blue-500 transition-colors tracking-[0.5em]">
                {link.label}
              </a>
            ))}
          </div>
          <p className="label-luxury opacity-10 text-[8px] tracking-[0.4em]">PATNALA ANALYTICS</p>
        </div>
      </footer>

      <ChatWidget data={data} />

      {showLogin && <LoginModal onClose={() => setShowLogin(false)} onLogin={handleLogin} recoveryEmail={data.recoveryEmail || data.email} officialEmail={data.email} />}
      {showInbox && isAdmin && (
        <InboxModal
          messages={inboxMessages}
          binnedMessages={binnedMessages}
          loading={inboxLoading}
          error={inboxError}
          actingId={actingMessageId}
          activeView={inboxView}
          onClose={() => setShowInbox(false)}
          onRefresh={() => loadInboxMessages(true)}
          onMoveToBin={handleMoveToBin}
          onRestore={handleRestoreInboxMessage}
          onDeleteForever={handleDeleteForever}
          onViewChange={setInboxView}
        />
      )}
      {editingProject && <EditProjectModal project={editingProject} onClose={() => setEditingProject(null)} onSave={handleSaveProject} />}
      {isAddingProject && <EditProjectModal project={typeof isAddingProject === 'string' ? { tags: [isAddingProject] } : {}} isNew onClose={() => setIsAddingProject(false)} onSave={handleSaveProject} />}
      {showProfileEdit && <EditProfileModal data={data} onClose={() => setShowProfileEdit(false)} onSave={persistData} onEditProject={setEditingProject} onAddNewProject={() => setIsAddingProject(true)} />}
      {previewProject && <ProjectPreviewModal project={previewProject} onClose={() => setPreviewProject(null)} />}
      {previewCert && <CertPreviewModal cert={previewCert} onClose={() => setPreviewCert(null)} />}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};

export default App;
