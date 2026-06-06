import React, { useState } from "react";
import { Lead, VisitStatus, UserRole } from "../types";
import { getStatusColorClass } from "../lib/utils";
import { 
  ArrowLeft, Search, Filter, Calendar, Hash, CheckSquare, ExternalLink, 
  Plus, Edit2, CheckCircle, RefreshCw, X, ShieldAlert, FileSpreadsheet
} from "lucide-react";

interface DetalhesLojaViewProps {
  storeName: string;
  leads: Lead[];
  onBack: () => void;
  onUpdateLead: (updated: Lead) => Promise<any>;
  onAddLead: (leadData: Omit<Lead, "id" | "sheetName" | "rowIndex" | "colIndex">) => Promise<any>;
  userRole: UserRole;
  selectedMonth: string;
}

export default function DetalhesLojaView({ 
  storeName, leads, onBack, onUpdateLead, onAddLead, userRole, selectedMonth 
}: DetalhesLojaViewProps) {
  // Filters State
  const [filterName, setFilterName] = useState("");
  const [filterDate, setFilterDate] = useState("");
  const [filterEvent, setFilterEvent] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  // UI state
  const [isAddingLead, setIsAddingLead] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Add Lead Form State
  const [newLeadName, setNewLeadName] = useState("");
  const [newLeadEvent, setNewLeadEvent] = useState("");
  const [newLeadDate, setNewLeadDate] = useState("");
  const [newLeadStatus, setNewLeadStatus] = useState<VisitStatus>(VisitStatus.PENDENTE);
  const [newLeadLink, setNewLeadLink] = useState("");

  // Edit Lead Modal State
  const [editingLead, setEditingLead] = useState<Lead | null>(null);

  // Filter Leads belonging to this store and select month
  const storeLeads = leads.filter(l => l.storeName === storeName && l.sheetName === selectedMonth);

  // Apply filters in real-time
  const filteredLeads = storeLeads.filter(lead => {
    const matchesName = lead.name.toLowerCase().includes(filterName.toLowerCase());
    const matchesDate = filterDate ? lead.date === filterDate : true;
    const matchesEvent = lead.eventNo.toLowerCase().includes(filterEvent.toLowerCase());
    const matchesStatus = filterStatus ? lead.status === filterStatus : true;
    return matchesName && matchesDate && matchesEvent && matchesStatus;
  });

  // Calculate stats
  const totalInStore = storeLeads.length;
  const filteredCount = filteredLeads.length;

  const handleStatusChange = async (lead: Lead, newStatus: VisitStatus) => {
    setIsLoading(true);
    setErrorMessage("");
    try {
      const updated = { ...lead, status: newStatus };
      await onUpdateLead(updated);
    } catch (err: any) {
      setErrorMessage("Erro ao atualizar o status na planilha: " + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLead) return;
    setIsLoading(true);
    setErrorMessage("");
    try {
      await onUpdateLead(editingLead);
      setEditingLead(null);
    } catch (err: any) {
      setErrorMessage("Falha ao salvar modificações: " + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLeadName.trim() || !newLeadEvent.trim() || !newLeadDate) {
      setErrorMessage("Por favor, preencha todos os campos obrigatórios.");
      return;
    }

    setIsLoading(true);
    setErrorMessage("");
    try {
      await onAddLead({
        storeName,
        name: newLeadName,
        eventNo: newLeadEvent,
        date: newLeadDate,
        status: newLeadStatus,
        link: newLeadLink.trim() || undefined
      });

      // Reset form
      setNewLeadName("");
      setNewLeadEvent("");
      setNewLeadDate("");
      setNewLeadStatus(VisitStatus.PENDENTE);
      setNewLeadLink("");
      setIsAddingLead(false);
    } catch (err: any) {
      setErrorMessage("Falha ao adicionar novo lead na planilha: " + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const clearFilters = () => {
    setFilterName("");
    setFilterDate("");
    setFilterEvent("");
    setFilterStatus("");
  };

  return (
    <div id="detalhes-loja-view" className="space-y-6 animate-in fade-in duration-300">
      
      {/* Header Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button 
            id="back-to-stores-btn"
            onClick={onBack}
            className="p-2.5 bg-slate-855 bg-slate-800 border border-slate-700 text-slate-300 hover:text-white rounded-lg transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <span className="text-[10px] uppercase tracking-wider text-blue-400 font-mono font-bold">Menu Lojas</span>
            <h2 id="store-title-header" className="text-xl font-sans font-bold tracking-tight text-white flex items-center gap-2">
              {storeName}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {userRole === UserRole.ADMIN ? (
            <button 
              id="add-new-lead-btn"
              onClick={() => setIsAddingLead(true)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-sans font-medium flex items-center gap-1.5 cursor-pointer shadow shadow-blue-500/10 transition-all"
            >
              <Plus className="w-4 h-4" /> Novo Lead (Tabela)
            </button>
          ) : (
            <span className="flex items-center gap-1 text-[11px] font-mono text-slate-400 bg-slate-800 px-3 py-1 rounded-full border border-slate-700">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-500" /> Modo Visualização (Status editável)
            </span>
          )}
        </div>
      </div>

      {errorMessage && (
        <div className="bg-rose-500/10 border border-rose-500/30 rounded-lg p-3 text-xs text-rose-400 flex items-center gap-2 animate-bounce">
          <ShieldAlert className="w-4 h-4 flex-shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Grid of Filtering Mechanisms */}
      <div id="filter-panel" className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-3 shadow-xl">
        <div className="flex justify-between items-center pb-2 border-b border-slate-800">
          <span className="text-xs font-mono font-semibold tracking-wide text-slate-300 flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-blue-400" /> Filtros Avançados
          </span>
          {(filterName || filterDate || filterEvent || filterStatus) && (
            <button 
              onClick={clearFilters}
              className="text-[11px] underline text-slate-400 hover:text-blue-400 font-mono cursor-pointer"
            >
              Limpar Filtros
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {/* Name Filter */}
          <div className="relative">
            <Search className="absolute left-3 top-3 w-3.5 h-3.5 text-slate-400" />
            <input 
              type="text"
              placeholder="Pesquisar por nome..."
              value={filterName}
              onChange={(e) => setFilterName(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 text-slate-200 pl-9 pr-3 py-2.5 rounded-lg font-mono placeholder:text-slate-500 outline-none transition"
            />
          </div>

          {/* Date Filter */}
          <div className="relative">
            <Calendar className="absolute left-3 top-3 w-3.5 h-3.5 text-slate-400" />
            <input 
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 text-slate-200 pl-9 pr-3 py-2.5 rounded-lg font-mono outline-none transition"
            />
          </div>

          {/* Event Filter */}
          <div className="relative">
            <Hash className="absolute left-3 top-3 w-3.5 h-3.5 text-slate-400" />
            <input 
              type="text"
              placeholder="Nº Evento..."
              value={filterEvent}
              onChange={(e) => setFilterEvent(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 text-slate-200 pl-9 pr-3 py-2.5 rounded-lg font-mono placeholder:text-slate-500 outline-none transition"
            />
          </div>

          {/* Status Filter */}
          <div className="relative">
            <CheckSquare className="absolute left-3 top-3 w-3.5 h-3.5 text-slate-400" />
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 text-slate-200 pl-9 pr-3 py-2.5 rounded-lg font-mono outline-none appearance-none transition"
            >
              <option value="">Avisos: Todos os Status</option>
              <option value={VisitStatus.AGENDADA}>Agendada</option>
              <option value={VisitStatus.PENDENTE}>Pendente</option>
              <option value={VisitStatus.REALIZADA}>Realizada</option>
            </select>
          </div>
        </div>
      </div>

      {/* Leads Table Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        
        {/* Table info header */}
        <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-900/50">
          <span className="text-xs font-mono text-slate-400">
            Mostrando <strong>{filteredCount}</strong> de <strong>{totalInStore}</strong> leads em {selectedMonth}
          </span>
          {isLoading && (
            <span className="flex items-center gap-1.5 text-xs text-blue-400 font-mono">
              <RefreshCw className="w-3" /> Atualizando...
            </span>
          )}
        </div>

        {/* Responsive Grid/Wrapper */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/40 text-[11px] font-mono uppercase tracking-wider text-slate-400 select-none">
                <th className="py-4 px-5 font-semibold">Nome</th>
                <th className="py-4 px-5 font-semibold">Nº Evento</th>
                <th className="py-4 px-5 font-semibold">Data da Visita</th>
                <th className="py-4 px-5 font-semibold">Visita Agendada</th>
                <th className="py-4 px-5 font-semibold">Link Associado</th>
                {userRole === UserRole.ADMIN && <th className="py-4 px-5 font-semibold text-center">Ações</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan={userRole === UserRole.ADMIN ? 6 : 5} className="py-12 text-center text-xs text-slate-550 font-mono">
                    Nenhum cliente correspondente aos filtros foi encontrado.
                  </td>
                </tr>
              ) : (
                filteredLeads.map(lead => (
                  <tr key={lead.id} className="hover:bg-slate-800/20 transition-colors text-xs font-mono">
                    
                    {/* CLIENT NAME with associated hyperlink indicator */}
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-2">
                        <span className="font-sans font-semibold text-slate-100">{lead.name}</span>
                        {lead.link && (
                          <span className="p-0.5 bg-blue-500/10 rounded text-blue-400 border border-blue-500/20" title="Link configurado na planilha">
                            <FileSpreadsheet className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>
                    </td>

                    {/* EVENT NUMBER */}
                    <td className="py-4 px-5 text-slate-300">
                      <span className="bg-slate-850 bg-slate-850 px-2 py-0.5 rounded border border-slate-750 text-[11px] font-semibold text-slate-300 font-mono border-slate-800">
                        {lead.eventNo}
                      </span>
                    </td>

                    {/* DATE */}
                    <td className="py-4 px-5 text-slate-300">
                      {lead.date ? new Date(lead.date + "T00:00:00").toLocaleDateString("pt-BR") : "S/D"}
                    </td>

                    {/* VISIT STATUS - Editable by both Roles */}
                    <td className="py-4 px-5">
                      <select
                        value={lead.status}
                        onChange={(e) => handleStatusChange(lead, e.target.value as VisitStatus)}
                        className={`px-2 py-1.5 rounded-md text-[11px] font-semibold border outline-none appearance-none cursor-pointer ${getStatusColorClass(lead.status)}`}
                        disabled={isLoading}
                      >
                        <option value={VisitStatus.PENDENTE}>🟡 Pendente</option>
                        <option value={VisitStatus.AGENDADA}>🟢 Agendada</option>
                        <option value={VisitStatus.REALIZADA}>🔵 Realizada</option>
                      </select>
                    </td>

                    {/* HYPERLINK ORIGINAL (ABRIR CLIENTE) */}
                    <td className="py-4 px-5">
                      {lead.link ? (
                        <a 
                          href={lead.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 rounded-md border border-blue-500/15 font-sans text-xs underline cursor-pointer transition select-none"
                        >
                          <ExternalLink className="w-3.5 h-3.5" /> Abrir Cliente
                        </a>
                      ) : (
                        <span className="text-slate-500 text-[11px]">Nenhum link</span>
                      )}
                    </td>

                    {/* ADMIN ACTIONS */}
                    {userRole === UserRole.ADMIN && (
                      <td className="py-4 px-5 text-center font-sans">
                        <button 
                          onClick={() => setEditingLead(lead)}
                          className="p-1.5 text-slate-400 hover:text-blue-400 rounded hover:bg-slate-800 transition-colors cursor-pointer inline-flex items-center"
                          title="Editar todos os campos"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE LEAD DIALOG (ADMIN ROW) */}
      {isAddingLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-250">
            <div className="p-6 border-b border-slate-800 flex justify-between items-center text-white bg-slate-950/40">
              <h3 className="font-sans font-bold text-sm flex items-center gap-1.5">
                <FileSpreadsheet className="w-4 h-4 text-blue-400" /> Adicionar Lead ({storeName})
              </h3>
              <button 
                onClick={() => setIsAddingLead(false)}
                className="text-slate-400 hover:text-white p-1 rounded-md hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateLead} className="p-6 space-y-4 text-xs font-mono">
              <div className="space-y-1">
                <label className="text-slate-400 block font-semibold">Nome do Cliente *</label>
                <input 
                  type="text"
                  required
                  placeholder="Nome completo..."
                  value={newLeadName}
                  onChange={(e) => setNewLeadName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 text-slate-200 px-3 py-2.5 rounded-lg outline-none transition"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-slate-400 block font-semibold">Nº Evento *</label>
                  <input 
                    type="text"
                    required
                    placeholder="Ex: EV-1049"
                    value={newLeadEvent}
                    onChange={(e) => setNewLeadEvent(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 text-slate-200 px-3 py-2.5 rounded-lg outline-none transition"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-400 block font-semibold">Data da Visita *</label>
                  <input 
                    type="date"
                    required
                    value={newLeadDate}
                    onChange={(e) => setNewLeadDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 text-slate-200 px-3 py-2.5 rounded-lg outline-none transition"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 block font-semibold">Hyperlink do Lead (URL Opcional)</label>
                <input 
                  type="url"
                  placeholder="https://suacrm.com/lead/..."
                  value={newLeadLink}
                  onChange={(e) => setNewLeadLink(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 text-slate-200 px-3 py-2.5 rounded-lg outline-none transition"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 block font-semibold">Visita Status Inicial</label>
                <select
                  value={newLeadStatus}
                  onChange={(e) => setNewLeadStatus(e.target.value as VisitStatus)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 text-slate-200 px-3 py-2.5 rounded-lg outline-none transition"
                >
                  <option value={VisitStatus.PENDENTE}>🟡 Pendente</option>
                  <option value={VisitStatus.AGENDADA}>🟢 Agendada</option>
                  <option value={VisitStatus.REALIZADA}>🔵 Realizada</option>
                </select>
              </div>

              <div className="pt-4 flex justify-end gap-2 text-sm font-sans">
                <button 
                  type="button" 
                  onClick={() => setIsAddingLead(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg cursor-pointer transition"
                  disabled={isLoading}
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  disabled={isLoading}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-1.5 cursor-pointer shadow shadow-blue-500/10 transition"
                >
                  {isLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  Salvar na Planilha
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT MODAL DIALOG (ADMIN COMPLETE ACTION) */}
      {editingLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-250">
            <div className="p-6 border-b border-slate-800 flex justify-between items-center text-white bg-slate-950/40">
              <h3 className="font-sans font-bold text-sm flex items-center gap-1.5">
                <Edit2 className="w-4 h-4 text-blue-400" /> Editar Registro de Lead
              </h3>
              <button 
                onClick={() => setEditingLead(null)}
                className="text-slate-400 hover:text-white p-1 rounded-md hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleEditSave} className="p-6 space-y-4 text-xs font-mono">
              <div className="space-y-1">
                <label className="text-slate-400 block font-semibold">Nome do Cliente *</label>
                <input 
                  type="text"
                  required
                  value={editingLead.name}
                  onChange={(e) => setEditingLead({ ...editingLead, name: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 text-slate-200 px-3 py-2.5 rounded-lg outline-none transition"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-slate-400 block font-semibold">Nº Evento *</label>
                  <input 
                    type="text"
                    required
                    value={editingLead.eventNo}
                    onChange={(e) => setEditingLead({ ...editingLead, eventNo: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 text-slate-200 px-3 py-2.5 rounded-lg outline-none transition"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-400 block font-semibold">Data da Visita *</label>
                  <input 
                    type="date"
                    required
                    value={editingLead.date}
                    onChange={(e) => setEditingLead({ ...editingLead, date: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 text-slate-200 px-3 py-2.5 rounded-lg outline-none transition"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 block font-semibold">Hyperlink do Lead (URL)</label>
                <input 
                  type="url"
                  placeholder="https://..."
                  value={editingLead.link || ""}
                  onChange={(e) => setEditingLead({ ...editingLead, link: e.target.value || undefined })}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 text-slate-200 px-3 py-2.5 rounded-lg outline-none transition"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 block font-semibold">Visita Status</label>
                <select
                  value={editingLead.status}
                  onChange={(e) => setEditingLead({ ...editingLead, status: e.target.value as VisitStatus })}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 text-slate-200 px-3 py-2.5 rounded-lg outline-none transition"
                >
                  <option value={VisitStatus.PENDENTE}>🟡 Pendente</option>
                  <option value={VisitStatus.AGENDADA}>🟢 Agendada</option>
                  <option value={VisitStatus.REALIZADA}>🔵 Realizada</option>
                </select>
              </div>

              <p className="text-[10px] text-slate-400 font-mono italic">
                Carga de salvamento direto no Range: '{editingLead.sheetName}'!{editingLead.rowIndex} (ColIndex {editingLead.colIndex})
              </p>

              <div className="pt-4 flex justify-end gap-2 text-sm font-sans">
                <button 
                  type="button" 
                  onClick={() => setEditingLead(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg cursor-pointer transition"
                  disabled={isLoading}
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  disabled={isLoading}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-1.5 cursor-pointer shadow shadow-blue-500/10 transition"
                >
                  {isLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  Atualizar Planilha
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
