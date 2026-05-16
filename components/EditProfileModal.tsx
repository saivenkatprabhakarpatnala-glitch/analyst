
import React, { useState } from 'react';
import { PortfolioData, Experience, Skill, Project, AdminPanel, ContactCategory, Certification, SectionVisibility } from '../types';
import CertificationImage from './CertificationImage';

interface EditProfileModalProps {
  data: PortfolioData;
  onClose: () => void;
  onSave: (updatedData: PortfolioData) => void;
  onEditProject?: (project: Project) => void;
  onAddNewProject?: () => void;
}

const EditProfileModal: React.FC<EditProfileModalProps> = ({ data, onClose, onSave, onEditProject, onAddNewProject }) => {
  const initialContactCategories = data.contactCategories !== undefined
    ? data.contactCategories
    : [
        { id: 'github', label: 'GitHub', value: data.socials.github },
        { id: 'linkedin', label: 'LinkedIn', value: data.socials.linkedin },
        { id: 'behance', label: 'Behance', value: data.socials.behance },
        { id: 'dribbble', label: 'Dribbble', value: data.socials.dribbble }
      ].filter((item) => item.value && item.value !== '#');

  const [formData, setFormData] = useState<PortfolioData>({ ...data, contactCategories: initialContactCategories });
  const [activeTab, setActiveTab] = useState<string>('bio');
  const [isSuggestionLoading, setIsSuggestionLoading] = useState(false);
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const baseCategories = [
    { key: 'dashboard', defaultName: 'Dashboard Projects', filterTag: 'Dashboard' },
    { key: 'analytics', defaultName: 'Analytics Projects', filterTag: 'Analytics' },
    { key: 'automation', defaultName: 'Automation Projects', filterTag: 'Automation' }
  ] as const;
  const systemTabs = [
    { id: 'bio', label: 'Profile' },
    { id: 'exp', label: 'Timeline' },
    { id: 'skills', label: 'Skills' },
    { id: 'certs', label: 'Certifications' },
    { id: 'visibility', label: 'Visibility' },
    { id: 'panels', label: 'Panels' },
    { id: 'archive', label: 'Cases' },
    { id: 'contact', label: 'Contact' }
  ] as const;
  const customAdminPanels = formData.adminPanels || [];
  const commandCenterTabs = [
    ...systemTabs,
    ...customAdminPanels.map((panel) => ({ id: panel.id, label: panel.label || 'New Tab' }))
  ];

  const convertDriveLink = (url: string): string => {
    if (!url || !url.includes('drive.google.com')) return url;
    let fileId = '';
    const dMatch = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
    if (dMatch && dMatch[1]) fileId = dMatch[1];
    else {
      const idMatch = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
      if (idMatch && idMatch[1]) fileId = idMatch[1];
    }
    return fileId ? `https://drive.google.com/thumbnail?id=${fileId}&sz=w1000` : url;
  };

  const handleCertificationImageUpload = (index: number, file?: File) => {
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      window.alert('Please choose an image file.');
      return;
    }

    if (file.size > 1.5 * 1024 * 1024) {
      window.alert('Please choose an image smaller than 1.5 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;

      setFormData((current) => {
        const certifications = [...(current.certifications || [])];
        if (!certifications[index]) return current;

        certifications[index] = {
          ...certifications[index],
          badgeUrl: reader.result as string,
        };

        return { ...current, certifications };
      });
    };
    reader.readAsDataURL(file);
  };

  const handleSuggestion = async (type: 'bio' | 'experience' | 'skills', index?: number) => {
    setSuggestion("Suggestions are currently disabled.");
  };

  const handleAddExperience = () => {
    const newExp: Experience = { company: 'New Company', role: 'Data Analyst', period: '2024 - Present', description: ['New analytics achievement'] };
    setFormData({ ...formData, experience: [newExp, ...formData.experience] });
  };

  const handleUpdateExp = (index: number, field: keyof Experience, value: any) => {
    const newExp = [...formData.experience];
    newExp[index] = { ...newExp[index], [field]: value };
    setFormData({ ...formData, experience: newExp });
  };

  const handleAddSkillCategory = () => {
    const newSkill: Skill = { category: 'New Category', items: ['Skill 1'] };
    setFormData({ ...formData, skills: [...formData.skills, newSkill] });
  };

  const handleAddContactCategory = () => {
    const newCategory: ContactCategory = {
      id: `contact-${Date.now()}`,
      label: 'New Category',
      value: ''
    };

    setFormData({
      ...formData,
      contactCategories: [...(formData.contactCategories || []), newCategory]
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({ ...formData });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center px-4 bg-black/95 backdrop-blur-md">
      <div className="w-full max-w-4xl glass rounded-[2.5rem] shadow-2xl relative overflow-hidden border border-white/20 h-[85vh] flex flex-col">
        {/* Header */}
        <div className="p-8 border-b border-white/10 flex justify-between items-center bg-white/5">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-emerald-600 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
              </svg>
            </div>
            <div>
              <h2 className="text-2xl font-heading font-bold">{formData.adminPanelTitle?.trim() || 'Command Center'}</h2>
              <p className="text-xs text-emerald-400 font-bold tracking-widest uppercase opacity-60">{formData.adminPanelSubtitle?.trim() || 'Portfolio Data Controls'}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-3 text-gray-500 hover:text-white hover:bg-white/10 rounded-full transition-all">
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Navigation */}
        <div className="flex bg-white/5 border-b border-white/10 px-4 overflow-x-auto custom-scrollbar">
          {commandCenterTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => { setActiveTab(tab.id); setSuggestion(null); }}
              className={`px-6 py-4 text-xs font-bold uppercase tracking-widest transition-all whitespace-nowrap ${activeTab === tab.id ? 'text-emerald-400 border-b-2 border-emerald-400' : 'text-gray-500 hover:text-white'}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Suggestion Overlay */}
        {suggestion && (
          <div className="absolute top-36 left-8 right-8 z-30 p-6 bg-blue-600/20 backdrop-blur-xl border border-blue-500/30 rounded-2xl shadow-2xl">
            <div className="flex justify-between items-start mb-4">
              <span className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">Draft Suggestion</span>
              <button onClick={() => setSuggestion(null)} className="text-gray-400 hover:text-white">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <p className="text-sm text-gray-200 leading-relaxed italic mb-6">"{suggestion}"</p>
            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => {
                  if (activeTab === 'bio') setFormData({ ...formData, about: suggestion });
                  setSuggestion(null);
                }}
                className="px-4 py-2 bg-blue-600 text-white text-[10px] font-bold uppercase tracking-widest rounded-lg hover:bg-blue-500 transition-all"
              >
                Apply Change
              </button>
              <button onClick={() => setSuggestion(null)} className="px-4 py-2 bg-white/5 text-gray-400 text-[10px] font-bold uppercase tracking-widest rounded-lg">Ignore</button>
            </div>
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar">
          {activeTab === 'bio' && (
            <div className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Full Name</label>
                  <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-emerald-500 transition-all" />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Professional Tagline</label>
                  <input type="text" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-emerald-500 transition-all" />
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Biography</label>
                  <button
                    type="button"
                    onClick={() => handleSuggestion('bio')}
                    disabled={isSuggestionLoading}
                    className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-emerald-400 hover:text-white transition-all group disabled:opacity-50"
                  >
                    {isSuggestionLoading ? 'Analyzing...' : 'Draft Bio'}
                    <svg className={`h-3.5 w-3.5 ${isSuggestionLoading ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a2 2 0 00-1.96 1.414l-.477 2.387a2 2 0 001.414 1.96l2.387.477a2 2 0 001.96-1.414l.477-2.387a2 2 0 00-1.414-1.96l-2.387-.477z" />
                    </svg>
                  </button>
                </div>
                <textarea rows={5} value={formData.about} onChange={(e) => setFormData({ ...formData, about: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-emerald-500 transition-all text-sm leading-relaxed" />
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Availability Badge</label>
                  <input type="text" value={formData.availabilityStatus} onChange={(e) => setFormData({ ...formData, availabilityStatus: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-emerald-500 transition-all font-mono text-xs" />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Profile Image URL</label>
                  <input type="text" value={formData.profileImage} onChange={(e) => setFormData({ ...formData, profileImage: convertDriveLink(e.target.value) })} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-emerald-500 transition-all font-mono text-xs" />
                </div>
              </div>

              {/* Hero Section Text */}
              <div className="p-5 bg-blue-500/10 border border-blue-500/20 rounded-2xl space-y-5">
                <div>
                  <h3 className="text-blue-400 font-bold text-xs uppercase tracking-widest mb-1">Hero Section Text</h3>
                  <p className="text-gray-500 text-[11px] leading-relaxed">
                    The big headline on the landing page. Use a new line or <code className="text-white bg-black/40 px-1 rounded">/</code> to split into multiple lines (max 3). The middle line gets the blue gradient.
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Hero Headline</label>
                  <textarea
                    rows={3}
                    value={formData.heroHeadline}
                    onChange={(e) => setFormData({ ...formData, heroHeadline: e.target.value })}
                    placeholder={"Turning Data\nInto Decisions\nWith Clarity"}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-blue-500 transition-all text-sm leading-relaxed resize-none font-heading"
                  />
                  <p className="text-[10px] text-gray-600 ml-1">Each line = one row of the headline. Line 2 gets the gradient colour.</p>
                </div>

                {/* Font size control */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Headline Font Size</label>
                    <div className="flex items-center gap-2">
                      <span className="text-blue-400 font-mono text-xs font-bold">
                        {formData.heroFontSize != null ? `${formData.heroFontSize}vw` : 'Auto'}
                      </span>
                      {formData.heroFontSize != null && (
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, heroFontSize: undefined })}
                          className="text-[9px] font-bold uppercase tracking-widest text-gray-500 hover:text-red-400 transition-colors px-2 py-1 bg-white/5 rounded-lg"
                        >
                          Reset Auto
                        </button>
                      )}
                    </div>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={12}
                    step={0.5}
                    value={formData.heroFontSize ?? 7}
                    onChange={(e) => setFormData({ ...formData, heroFontSize: parseFloat(e.target.value) })}
                    className="w-full accent-blue-500 cursor-pointer"
                  />
                  <div className="flex justify-between text-[9px] text-gray-600 font-mono px-1">
                    <span>3vw — Small</span>
                    <span>7vw — Default</span>
                    <span>12vw — Large</span>
                  </div>
                  <p className="text-[10px] text-gray-600 ml-1">
                    Drag to set size manually. "Reset Auto" lets the size adjust automatically based on text length.
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Hero Subtext (optional)</label>
                  <textarea
                    rows={3}
                    value={formData.heroSubtext || ''}
                    onChange={(e) => setFormData({ ...formData, heroSubtext: e.target.value })}
                    placeholder="Leave blank to use the auto-generated name + title text"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-blue-500 transition-all text-sm leading-relaxed resize-none"
                  />
                  <p className="text-[10px] text-gray-600 ml-1">The smaller paragraph below the headline. Leave blank to auto-generate from your name and title.</p>
                </div>
              </div>              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Analytics Years Number</label>
                  <input
                    type="text"
                    value={formData.yearsExperience}
                    onChange={(e) => {
                      const newData = { ...formData, yearsExperience: e.target.value };
                      setFormData(newData);
                      onSave(newData);
                    }}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-emerald-500 transition-all font-mono text-xs"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Analytics Years Label</label>
                  <input
                    type="text"
                    value={formData.yearsExperienceLabel || ''}
                    onChange={(e) => {
                      const newData = { ...formData, yearsExperienceLabel: e.target.value };
                      setFormData(newData);
                      onSave(newData);
                    }}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-emerald-500 transition-all font-mono text-xs"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Resume / CV Resource URL</label>
                <div className="relative group">
                  <input
                    type="text"
                    value={formData.resumeUrl}
                    onChange={(e) => setFormData({ ...formData, resumeUrl: e.target.value })}
                    placeholder="Link to PDF, Google Drive, or personal site..."
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-4 text-white focus:ring-2 focus:ring-blue-500 transition-all font-mono text-xs pr-12"
                  />
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-600 group-focus-within:text-blue-500 transition-colors">
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'exp' && (
            <div className="space-y-8">
              <button type="button" onClick={handleAddExperience} className="w-full py-4 border-2 border-dashed border-emerald-500/20 text-emerald-400 rounded-2xl hover:bg-emerald-500/10 transition-all font-bold text-sm tracking-widest uppercase">
                + Append History Node
              </button>
              {formData.experience.map((exp, idx) => (
                <div key={idx} className="p-6 bg-white/5 border border-white/10 rounded-[2rem] space-y-6 relative group">
                  <div className="absolute top-6 right-6 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleSuggestion('experience', idx)}
                      disabled={isSuggestionLoading}
                      className="p-2 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500 hover:text-white rounded-full transition-all disabled:opacity-50"
                      title="Suggest Achievements"
                    >
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                    </button>
                    <button type="button" onClick={() => setFormData({ ...formData, experience: formData.experience.filter((_, i) => i !== idx) })} className="p-2 bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white rounded-full transition-all">
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                  </div>
                  <div className="grid md:grid-cols-3 gap-6">
                    <div className="space-y-1">
                      <label className="text-[10px] text-gray-500 font-bold uppercase tracking-tighter">Company</label>
                      <input type="text" value={exp.company} onChange={(e) => handleUpdateExp(idx, 'company', e.target.value)} className="w-full bg-transparent border-b border-white/10 py-1 text-white font-bold" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] text-gray-500 font-bold uppercase tracking-tighter">Role</label>
                      <input type="text" value={exp.role} onChange={(e) => handleUpdateExp(idx, 'role', e.target.value)} className="w-full bg-transparent border-b border-white/10 py-1 text-gray-300" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] text-gray-500 font-bold uppercase tracking-tighter">Period</label>
                      <input type="text" value={exp.period} onChange={(e) => handleUpdateExp(idx, 'period', e.target.value)} className="w-full bg-transparent border-b border-white/10 py-1 text-blue-400 font-mono text-xs" />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-500 font-bold uppercase tracking-tighter">Achievements (Newline separated)</label>
                    <textarea value={exp.description.join('\n')} onChange={(e) => handleUpdateExp(idx, 'description', e.target.value.split('\n'))} className="w-full bg-black/40 border border-white/5 rounded-xl p-4 text-xs text-gray-400" rows={3} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'certs' && (() => {
            const certs: Certification[] = formData.certifications || [];
            const updateCerts = (updated: Certification[]) => setFormData({ ...formData, certifications: updated });
            return (
              <div className="space-y-8">
                <button
                  type="button"
                  onClick={() => {
                    const newCert: Certification = {
                      id: `cert-${Date.now()}`,
                      title: 'New Certification',
                      issuer: 'Issuing Organization',
                      date: new Date().getFullYear().toString(),
                      credentialUrl: '#',
                      badgeUrl: ''
                    };
                    updateCerts([...certs, newCert]);
                  }}
                  className="w-full py-4 border-2 border-dashed border-blue-500/20 text-blue-400 rounded-2xl hover:bg-blue-500/10 transition-all font-bold text-sm tracking-widest uppercase"
                >
                  + Add Certification
                </button>
                {certs.map((cert, idx) => (
                  <div key={cert.id} className="p-6 bg-white/5 border border-white/10 rounded-[2rem] space-y-4 relative group">
                    <button
                      type="button"
                      onClick={() => updateCerts(certs.filter((_, i) => i !== idx))}
                      className="absolute top-6 right-6 p-2 bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white rounded-full transition-all"
                      title="Remove"
                    >
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                    <div className="grid md:grid-cols-2 gap-6 pr-14">
                      <div className="space-y-1">
                        <label className="text-[10px] text-gray-500 font-bold uppercase tracking-tighter">Certification Title</label>
                        <input
                          type="text"
                          value={cert.title}
                          onChange={(e) => { const n = [...certs]; n[idx] = { ...n[idx], title: e.target.value }; updateCerts(n); }}
                          className="w-full bg-transparent border-b border-white/10 py-2 text-white font-bold"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] text-gray-500 font-bold uppercase tracking-tighter">Issuing Organization</label>
                        <input
                          type="text"
                          value={cert.issuer}
                          onChange={(e) => { const n = [...certs]; n[idx] = { ...n[idx], issuer: e.target.value }; updateCerts(n); }}
                          className="w-full bg-transparent border-b border-white/10 py-2 text-gray-300"
                        />
                      </div>
                    </div>
                    <div className="grid md:grid-cols-2 gap-6">
                      <div className="space-y-1">
                        <label className="text-[10px] text-gray-500 font-bold uppercase tracking-tighter">Date / Year</label>
                        <input
                          type="text"
                          value={cert.date}
                          onChange={(e) => { const n = [...certs]; n[idx] = { ...n[idx], date: e.target.value }; updateCerts(n); }}
                          className="w-full bg-transparent border-b border-white/10 py-2 text-blue-400 font-mono text-xs"
                          placeholder="2024"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] text-gray-500 font-bold uppercase tracking-tighter">Credential URL</label>
                        <input
                          type="text"
                          value={cert.credentialUrl || ''}
                          onChange={(e) => { const n = [...certs]; n[idx] = { ...n[idx], credentialUrl: e.target.value }; updateCerts(n); }}
                          className="w-full bg-transparent border-b border-white/10 py-2 text-gray-400 font-mono text-xs"
                          placeholder="https://..."
                        />
                      </div>
                    </div>
                    <div className="grid gap-5 md:grid-cols-3">
                      <div className="relative aspect-video overflow-hidden rounded-2xl border border-white/10 bg-black/40">
                        <CertificationImage cert={cert} mediaClassName="p-2" />
                      </div>
                      <div className="space-y-3 md:col-span-2">
                        <div className="space-y-1">
                          <label className="text-[10px] text-gray-500 font-bold uppercase tracking-tighter">Certificate Image URL</label>
                          <input
                            type="text"
                            value={(cert.badgeUrl || '').startsWith('data:image') ? '' : cert.badgeUrl || ''}
                            onChange={(e) => { const n = [...certs]; n[idx] = { ...n[idx], badgeUrl: convertDriveLink(e.target.value) }; updateCerts(n); }}
                            className="w-full bg-transparent border-b border-white/10 py-2 text-gray-400 font-mono text-xs"
                            placeholder={(cert.badgeUrl || '').startsWith('data:image') ? 'Uploaded image saved' : 'https://...'}
                          />
                        </div>
                        <div className="flex flex-wrap gap-3">
                          <label
                            htmlFor={`cert-image-${cert.id}`}
                            className="cursor-pointer rounded-xl border border-blue-500/20 bg-blue-500/10 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-blue-300 hover:bg-blue-500/20 transition-all"
                          >
                            Upload Image
                          </label>
                          <input
                            id={`cert-image-${cert.id}`}
                            type="file"
                            accept="image/*"
                            className="sr-only"
                            onChange={(e) => handleCertificationImageUpload(idx, e.target.files?.[0])}
                          />
                          {cert.badgeUrl && (
                            <button
                              type="button"
                              onClick={() => { const n = [...certs]; n[idx] = { ...n[idx], badgeUrl: '' }; updateCerts(n); }}
                              className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-gray-400 hover:bg-white/10 hover:text-white transition-all"
                            >
                              Clear Image
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                {certs.length === 0 && (
                  <div className="text-center py-16 text-gray-600 text-sm">No certifications yet. Add one above.</div>
                )}
              </div>
            );
          })()}

          {activeTab === 'visibility' && (() => {
            const defaultVisibility: SectionVisibility = {
              about: true, projects: true, experience: true,
              skills: true, certifications: true, contact: true
            };
            const vis: SectionVisibility = { ...defaultVisibility, ...(formData.sectionVisibility || {}) };
            const sections: { key: keyof SectionVisibility; label: string; description: string }[] = [
              { key: 'about', label: 'About', description: 'Profile image, bio summary, and stats bento grid' },
              { key: 'projects', label: 'Case Studies', description: 'Project cards grouped by category' },
              { key: 'experience', label: 'Experience', description: 'Professional timeline entries' },
              { key: 'skills', label: 'Expertise', description: 'Skill category blocks' },
              { key: 'certifications', label: 'Certifications', description: 'Credential cards with issuer and date' },
              { key: 'contact', label: 'Contact', description: 'Contact form and social links' },
            ];
            const toggle = (key: keyof SectionVisibility) => {
              setFormData({ ...formData, sectionVisibility: { ...vis, [key]: !vis[key] } });
            };
            return (
              <div className="space-y-6">
                <div className="p-5 bg-blue-500/10 border border-blue-500/20 rounded-2xl">
                  <h3 className="text-blue-400 font-bold text-xs uppercase tracking-widest mb-2">Section Visibility</h3>
                  <p className="text-gray-400 text-xs leading-relaxed">
                    Toggle sections on or off. Disabled sections are hidden from visitors but your data is preserved.
                  </p>
                </div>
                <div className="space-y-3">
                  {sections.map(({ key, label, description }) => (
                    <div
                      key={key}
                      className={`flex items-center justify-between p-5 rounded-2xl border transition-all ${vis[key] ? 'bg-white/5 border-white/10' : 'bg-white/[0.02] border-white/5 opacity-60'}`}
                    >
                      <div>
                        <p className={`font-bold text-sm ${vis[key] ? 'text-white' : 'text-gray-500'}`}>{label}</p>
                        <p className="text-gray-600 text-[10px] uppercase tracking-widest mt-0.5">{description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggle(key)}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${vis[key] ? 'bg-emerald-500' : 'bg-white/10'}`}
                        aria-label={`Toggle ${label} section`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${vis[key] ? 'translate-x-6' : 'translate-x-1'}`}
                        />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {activeTab === 'panels' && (
            <div className="space-y-8">
              <div className="p-6 bg-white/5 border border-white/10 rounded-[2rem] space-y-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-emerald-400 font-bold text-xs uppercase tracking-widest mb-2">Command Center Tabs</h3>
                    <p className="text-gray-400 text-xs leading-relaxed">
                      Add more tabs next to Profile, Timeline, Skills, Cases, and Contact. Custom tabs can be renamed, reordered, opened, and removed.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const newPanel: AdminPanel = {
                        id: `custom-${Date.now()}`,
                        label: 'New Tab',
                        description: 'Add notes or controls for this custom Command Center tab.'
                      };
                      const newPanels = [...customAdminPanels, newPanel];
                      setFormData({ ...formData, adminPanels: newPanels });
                      setActiveTab(newPanel.id);
                    }}
                    className="px-4 py-2 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500 hover:text-white rounded-xl transition-all text-[10px] font-bold uppercase tracking-widest"
                  >
                    + Add Tab
                  </button>
                </div>

                <div className="space-y-4">
                  {systemTabs.map((tab) => (
                    <div key={tab.id} className="p-4 bg-white/[0.02] border border-white/5 rounded-2xl flex items-center justify-between gap-4">
                      <div>
                        <p className="text-white font-bold text-sm">{tab.label}</p>
                        <p className="text-gray-500 text-[10px] uppercase tracking-widest">System Tab</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className="px-4 py-2 bg-blue-500/10 text-blue-400 hover:bg-blue-500 hover:text-white rounded-xl transition-all text-[10px] font-bold uppercase tracking-widest"
                      >
                        Open
                      </button>
                    </div>
                  ))}

                  {customAdminPanels.map((panel, index) => {
                    const canMoveUp = index > 0;
                    const canMoveDown = index < customAdminPanels.length - 1;

                    return (
                      <div key={panel.id} className="p-4 bg-white/5 border border-white/10 rounded-2xl space-y-4">
                        <div className="flex items-center justify-between gap-4">
                          <div className="flex-1 space-y-2">
                            <label className="text-[10px] text-gray-500 font-bold uppercase tracking-tighter">Tab Name</label>
                            <input
                              type="text"
                              value={panel.label}
                              onChange={(e) => {
                                const newPanels = [...customAdminPanels];
                                newPanels[index] = { ...newPanels[index], label: e.target.value };
                                setFormData({ ...formData, adminPanels: newPanels });
                              }}
                              className="w-full bg-transparent border-b border-white/10 py-2 text-white font-bold"
                              placeholder="New Tab"
                            />
                          </div>
                          <div className="flex items-center gap-2 pt-5">
                            {canMoveUp && (
                              <button
                                type="button"
                                onClick={() => {
                                  const newPanels = [...customAdminPanels];
                                  const temp = newPanels[index - 1];
                                  newPanels[index - 1] = newPanels[index];
                                  newPanels[index] = temp;
                                  setFormData({ ...formData, adminPanels: newPanels });
                                }}
                                className="p-2 bg-blue-500/10 text-blue-400 hover:bg-blue-500 hover:text-white rounded-full transition-all"
                                title="Move Up"
                              >
                                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" /></svg>
                              </button>
                            )}
                            {canMoveDown && (
                              <button
                                type="button"
                                onClick={() => {
                                  const newPanels = [...customAdminPanels];
                                  const temp = newPanels[index + 1];
                                  newPanels[index + 1] = newPanels[index];
                                  newPanels[index] = temp;
                                  setFormData({ ...formData, adminPanels: newPanels });
                                }}
                                className="p-2 bg-blue-500/10 text-blue-400 hover:bg-blue-500 hover:text-white rounded-full transition-all"
                                title="Move Down"
                              >
                                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                const newPanels = customAdminPanels.filter((item) => item.id !== panel.id);
                                setFormData({ ...formData, adminPanels: newPanels });
                                if (activeTab === panel.id) {
                                  setActiveTab('archive');
                                }
                              }}
                              className="p-2 bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white rounded-full transition-all"
                              title="Delete Tab"
                            >
                              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                            </button>
                            <button
                              type="button"
                              onClick={() => setActiveTab(panel.id)}
                              className="px-4 py-2 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500 hover:text-white rounded-xl transition-all text-[10px] font-bold uppercase tracking-widest"
                            >
                              Open
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'archive' && (
            <div className="space-y-8">

              <div className="p-6 bg-white/5 border border-white/10 rounded-[2rem] space-y-6">
                <div>
                  <h3 className="text-emerald-400 font-bold text-xs uppercase tracking-widest mb-2">Command Center Labels</h3>
                  <p className="text-gray-400 text-xs leading-relaxed">
                    Change the title and subtitle shown at the top of this admin modal.
                  </p>
                </div>
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] text-gray-500 font-bold uppercase tracking-tighter">Panel Title</label>
                    <input
                      type="text"
                      value={formData.adminPanelTitle || ''}
                      onChange={(e) => setFormData({ ...formData, adminPanelTitle: e.target.value })}
                      placeholder="Command Center"
                      className="w-full bg-transparent border-b border-white/10 py-2 text-white font-bold"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] text-gray-500 font-bold uppercase tracking-tighter">Panel Subtitle</label>
                    <input
                      type="text"
                      value={formData.adminPanelSubtitle || ''}
                      onChange={(e) => setFormData({ ...formData, adminPanelSubtitle: e.target.value })}
                      placeholder="Portfolio Data Controls"
                      className="w-full bg-transparent border-b border-white/10 py-2 text-emerald-400 font-mono text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="bg-blue-500/10 border border-blue-500/20 rounded-2xl p-6 mb-6">
                <h3 className="text-blue-400 font-bold text-xs uppercase tracking-widest mb-2">Category Logic</h3>
                <p className="text-gray-400 text-xs leading-relaxed">
                  System base categories for dashboards, analytics, and automation are available first.
                  Append custom categories below to display them sequentially after the base categories.
                  Define custom project rules using tags (e.g., <code className="text-white bg-black/50 px-1 rounded">SQL, Dashboard</code> or <code className="text-white bg-black/50 px-1 rounded">!Automation</code>).
                </p>
              </div>

              <button type="button" onClick={() => {
                const newCat = { name: 'New Category', filterTag: '' };
                setFormData({ ...formData, projectCategories: [...(formData.projectCategories || []), newCat] });
              }} className="w-full py-4 border-2 border-dashed border-emerald-500/20 text-emerald-400 rounded-2xl hover:bg-emerald-500/10 transition-all font-bold text-sm tracking-widest uppercase">
                + Append Category Node
              </button>

              <div className="space-y-4">
                {baseCategories.map((base) => {
                  const existingCategory = (formData.projectCategories || []).find(
                    c => c.filterTag === base.filterTag || c.name === base.defaultName
                  );
                  const categoryName = existingCategory?.name || base.defaultName;
                  const categoryIndex = (formData.projectCategories || []).findIndex(
                    c => c.filterTag === base.filterTag || c.name === base.defaultName
                  );
                  const categories = formData.projectCategories || [];
                  const canMoveUp = categoryIndex > 0;
                  const canMoveDown = categoryIndex !== -1 && categoryIndex < categories.length - 1;

                  return (
                    <div key={base.key} className="p-6 bg-white/[0.02] border border-white/5 rounded-[2rem] space-y-4 relative group">
                      <div className="absolute top-6 right-6 flex items-center gap-2">
                        {canMoveUp && (
                          <button
                            type="button"
                            onClick={() => {
                              if (categoryIndex <= 0) return;
                              const newCats = [...categories];
                              const temp = newCats[categoryIndex - 1];
                              newCats[categoryIndex - 1] = newCats[categoryIndex];
                              newCats[categoryIndex] = temp;
                              setFormData({ ...formData, projectCategories: newCats });
                            }}
                            className="p-2 bg-blue-500/10 text-blue-400 hover:bg-blue-500 hover:text-white rounded-full transition-all"
                            title="Move Up"
                          >
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" /></svg>
                          </button>
                        )}
                        {canMoveDown && (
                          <button
                            type="button"
                            onClick={() => {
                              if (categoryIndex === -1 || categoryIndex >= categories.length - 1) return;
                              const newCats = [...categories];
                              const temp = newCats[categoryIndex + 1];
                              newCats[categoryIndex + 1] = newCats[categoryIndex];
                              newCats[categoryIndex] = temp;
                              setFormData({ ...formData, projectCategories: newCats });
                            }}
                            className="p-2 bg-blue-500/10 text-blue-400 hover:bg-blue-500 hover:text-white rounded-full transition-all"
                            title="Move Down"
                          >
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            if (categoryIndex === -1) return;
                            const newCats = categories.filter((_, index) => index !== categoryIndex);
                            setFormData({ ...formData, projectCategories: newCats });
                          }}
                          className="p-2 bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white rounded-full transition-all"
                          title="Remove Category"
                        >
                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                        <div className="text-[10px] font-bold uppercase tracking-widest text-blue-500/70 bg-blue-500/10 px-3 py-1 rounded-full">System Filter</div>
                      </div>
                      <div className="grid md:grid-cols-2 gap-6 pr-28">
                        <div className="space-y-2">
                          <label className="text-[10px] text-gray-500 font-bold uppercase tracking-tighter">Category Name</label>
                          <input
                            type="text"
                            value={categoryName}
                            onChange={(e) => {
                              const newName = e.target.value;
                              const categories = [...(formData.projectCategories || [])];
                              const existingIndex = categories.findIndex(
                                c => c.filterTag === base.filterTag || c.name === base.defaultName
                              );

                              if (existingIndex >= 0) {
                                categories[existingIndex] = { ...categories[existingIndex], name: newName, filterTag: base.filterTag };
                              } else {
                                categories.unshift({ name: newName, filterTag: base.filterTag });
                              }

                              setFormData({ ...formData, projectCategories: categories });
                            }}
                            className="w-full bg-transparent border-b border-white/10 py-2 text-white font-bold"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] text-gray-500 font-bold uppercase tracking-tighter">Filter Tags</label>
                          <input type="text" value={base.filterTag} disabled className="w-full bg-transparent border-b border-white/5 py-2 text-blue-400 font-mono text-xs cursor-not-allowed opacity-70" />
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* Custom Nodes */}
                {(formData.projectCategories || []).map((cat, actualIdx) => {
                  if (baseCategories.some(base => cat.filterTag === base.filterTag)) return null;

                  const canMoveUp = formData.projectCategories!.findIndex((c, i) => i < actualIdx && !baseCategories.some(base => c.filterTag === base.filterTag)) !== -1;
                  const canMoveDown = formData.projectCategories!.findIndex((c, i) => i > actualIdx && !baseCategories.some(base => c.filterTag === base.filterTag)) !== -1;

                  const moveCategory = (direction: 'up' | 'down') => {
                    const newCats = [...(formData.projectCategories || [])];
                    let swapIdx = -1;
                    if (direction === 'up') {
                      for (let i = actualIdx - 1; i >= 0; i--) {
                        if (!baseCategories.some(base => newCats[i].filterTag === base.filterTag)) { swapIdx = i; break; }
                      }
                    } else {
                      for (let i = actualIdx + 1; i < newCats.length; i++) {
                        if (!baseCategories.some(base => newCats[i].filterTag === base.filterTag)) { swapIdx = i; break; }
                      }
                    }
                    if (swapIdx !== -1) {
                      const temp = newCats[actualIdx];
                      newCats[actualIdx] = newCats[swapIdx];
                      newCats[swapIdx] = temp;
                      setFormData({ ...formData, projectCategories: newCats });
                    }
                  };

                  return (
                    <div key={actualIdx} className="p-6 bg-white/5 border border-white/10 rounded-[2rem] space-y-4 relative group">
                      <div className="absolute top-6 right-6 flex items-center gap-2">
                        {canMoveUp && (
                          <button type="button" onClick={() => moveCategory('up')} className="p-2 bg-blue-500/10 text-blue-400 hover:bg-blue-500 hover:text-white rounded-full transition-all" title="Move Up">
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" /></svg>
                          </button>
                        )}
                        {canMoveDown && (
                          <button type="button" onClick={() => moveCategory('down')} className="p-2 bg-blue-500/10 text-blue-400 hover:bg-blue-500 hover:text-white rounded-full transition-all" title="Move Down">
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                          </button>
                        )}
                        <button type="button" onClick={() => {
                          const newCats = [...(formData.projectCategories || [])];
                          newCats.splice(actualIdx, 1);
                          setFormData({ ...formData, projectCategories: newCats });
                        }} className="p-2 bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white rounded-full transition-all" title="Delete">
                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                      </div>
                      <div className="grid md:grid-cols-2 gap-6 pr-24">
                        <div className="space-y-2">
                          <label className="text-[10px] text-gray-500 font-bold uppercase tracking-tighter">Category Name</label>
                          <input type="text" value={cat.name} onChange={(e) => {
                            const newCats = [...(formData.projectCategories || [])];
                            newCats[actualIdx] = { ...newCats[actualIdx], name: e.target.value };
                            setFormData({ ...formData, projectCategories: newCats });
                          }} className="w-full bg-transparent border-b border-white/10 py-2 text-white font-bold" placeholder="E.g., Custom Category" />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] text-gray-500 font-bold uppercase tracking-tighter">Filter Tags (Comma Separated)</label>
                          <input type="text" value={cat.filterTag} onChange={(e) => {
                            const newCats = [...(formData.projectCategories || [])];
                            newCats[actualIdx] = { ...newCats[actualIdx], filterTag: e.target.value };
                            setFormData({ ...formData, projectCategories: newCats });
                          }} className="w-full bg-transparent border-b border-white/10 py-2 text-blue-400 font-mono text-xs" placeholder="E.g., SQL, Dashboard or !Automation" />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'skills' && (
            <div className="space-y-8">
              <button type="button" onClick={handleAddSkillCategory} className="w-full py-4 border-2 border-dashed border-emerald-500/20 text-emerald-400 rounded-2xl hover:bg-emerald-500/10 transition-all font-bold text-sm tracking-widest uppercase">
                + Register Skill Module
              </button>
              <div className="grid md:grid-cols-2 gap-6">
                {formData.skills.map((skill, idx) => (
                  <div key={idx} className="p-6 bg-white/5 border border-white/10 rounded-[2rem] space-y-4 relative group">
                    <div className="flex justify-between items-center">
                      <input type="text" value={skill.category} onChange={(e) => {
                        const newSkills = [...formData.skills];
                        newSkills[idx].category = e.target.value;
                        setFormData({ ...formData, skills: newSkills });
                      }} className="bg-transparent border-b border-emerald-500/30 text-emerald-400 font-bold text-lg" />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSuggestion('skills', idx)}
                          className="text-emerald-500/40 hover:text-emerald-400 transition-all"
                          title="Suggest Skills"
                        >
                          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                        </button>
                        <button type="button" onClick={() => setFormData({ ...formData, skills: formData.skills.filter((_, i) => i !== idx) })} className="text-red-500/40 hover:text-red-500 p-1">
                          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                      </div>
                    </div>
                    <textarea value={skill.items.join(', ')} onChange={(e) => {
                      const newSkills = [...formData.skills];
                      newSkills[idx].items = e.target.value.split(',').map(s => s.trim());
                      setFormData({ ...formData, skills: newSkills });
                    }} className="w-full bg-black/30 border border-white/5 rounded-xl p-4 text-xs text-gray-300 min-h-[100px]" placeholder="Skill 1, Skill 2, etc..." />
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'contact' && (
            <div className="space-y-8">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Official Email</label>
                  <input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-emerald-500 transition-all font-mono text-xs" />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Direct Phone</label>
                  <input type="text" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-emerald-500 transition-all font-mono text-xs" />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Recovery Email For OTP</label>
                <input
                  type="email"
                  value={formData.recoveryEmail || ''}
                  onChange={(e) => setFormData({ ...formData, recoveryEmail: e.target.value })}
                  placeholder="Email address that should receive forgot-password OTP"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-emerald-500 transition-all font-mono text-xs"
                />
                <p className="text-[11px] text-gray-500 leading-relaxed">
                  Forgot-password codes will be sent to this address. If empty, the app will use the official email above.
                </p>
              </div>

              <div className="space-y-6">
                <div className="flex items-center justify-between gap-4 border-b border-white/5 pb-4">
                  <h3 className="text-xs font-bold text-gray-500 uppercase tracking-[0.5em]">Social Ecosystem</h3>
                  <button
                    type="button"
                    onClick={handleAddContactCategory}
                    className="px-4 py-2 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500 hover:text-white rounded-xl transition-all text-[10px] font-bold uppercase tracking-widest"
                  >
                    + Add Category
                  </button>
                </div>
                <div className="space-y-4">
                  {(formData.contactCategories || []).map((category, index) => (
                    <div key={category.id} className="p-5 bg-white/5 border border-white/10 rounded-[1.5rem] space-y-4">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex-1 grid md:grid-cols-2 gap-6">
                          <div className="space-y-2">
                            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest ml-1">Category Name</label>
                            <input
                              type="text"
                              value={category.label}
                              onChange={(e) => {
                                const updated = [...(formData.contactCategories || [])];
                                updated[index] = { ...updated[index], label: e.target.value };
                                setFormData({ ...formData, contactCategories: updated });
                              }}
                              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-emerald-500 transition-all"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest ml-1">Link / Value</label>
                            <input
                              type="text"
                              value={category.value}
                              onChange={(e) => {
                                const updated = [...(formData.contactCategories || [])];
                                updated[index] = { ...updated[index], value: e.target.value };
                                setFormData({ ...formData, contactCategories: updated });
                              }}
                              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-emerald-500 transition-all font-mono text-[10px]"
                            />
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const updated = (formData.contactCategories || []).filter((item) => item.id !== category.id);
                            setFormData({ ...formData, contactCategories: updated });
                          }}
                          className="mt-7 p-2 bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white rounded-full transition-all"
                          title="Remove Category"
                        >
                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {!systemTabs.some((tab) => tab.id === activeTab) && (() => {
            const activeCustomPanel = customAdminPanels.find((panel) => panel.id === activeTab);
            if (!activeCustomPanel) return null;

            return (
              <div className="space-y-8">
                <div className="p-6 bg-white/5 border border-white/10 rounded-[2rem] space-y-6">
                  <div>
                    <h3 className="text-emerald-400 font-bold text-xs uppercase tracking-widest mb-2">Custom Command Center Tab</h3>
                    <p className="text-gray-400 text-xs leading-relaxed">
                      Configure this extra tab and use it as a flexible space for notes, checklist items, or future controls.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Tab Label</label>
                    <input
                      type="text"
                      value={activeCustomPanel.label}
                      onChange={(e) => {
                        const newPanels = customAdminPanels.map((panel) =>
                          panel.id === activeCustomPanel.id ? { ...panel, label: e.target.value } : panel
                        );
                        setFormData({ ...formData, adminPanels: newPanels });
                      }}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-emerald-500 transition-all"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Tab Notes</label>
                    <textarea
                      rows={8}
                      value={activeCustomPanel.description || ''}
                      onChange={(e) => {
                        const newPanels = customAdminPanels.map((panel) =>
                          panel.id === activeCustomPanel.id ? { ...panel, description: e.target.value } : panel
                        );
                        setFormData({ ...formData, adminPanels: newPanels });
                      }}
                      placeholder="Add content, reminders, process notes, or future admin controls for this tab..."
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-emerald-500 transition-all text-sm leading-relaxed"
                    />
                  </div>
                </div>
              </div>
            );
          })()}
        </form>

        {/* Footer */}
        <div className="p-8 border-t border-white/10 bg-white/5 flex gap-4">
          <button type="button" onClick={onClose} className="flex-1 bg-white/5 py-4 rounded-2xl font-bold uppercase tracking-widest text-xs border border-white/5">Cancel</button>
          <button type="button" onClick={handleSubmit} className="flex-[2] bg-emerald-600 py-4 rounded-2xl font-bold uppercase tracking-widest text-xs shadow-2xl shadow-emerald-500/30 hover:bg-emerald-500 transform active:scale-95 transition-all">Apply Global State</button>
        </div>
      </div>
    </div>
  );
};

export default EditProfileModal;
