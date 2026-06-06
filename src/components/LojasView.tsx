import React from "react";
import { Lead, VisitStatus, Store } from "../types";
import { Building2, Calendar, Clock, ChevronRight, UserCheck } from "lucide-react";

interface LojasViewProps {
  leads: Lead[];
  stores: Store[];
  selectedMonth: string;
  onSelectStore: (storeName: string) => void;
}

export default function LojasView({ leads, stores, selectedMonth, onSelectStore }: LojasViewProps) {
  // Filter leads for the selected month
  const filteredLeads = leads.filter(l => l.sheetName === selectedMonth);

  return (
    <div id="lojas-view-container" className="space-y-6 animate-in fade-in duration-300">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-sans font-bold tracking-tight text-white">Lojas Cadastradas</h2>
          <p className="text-xs text-slate-400 font-mono mt-0.5">Clique em qualquer loja para abrir a tabela de detalhes e filtros.</p>
        </div>
        <span className="text-xs bg-blue-500/15 border border-blue-500/30 text-blue-400 px-3 py-1.5 rounded-full font-mono font-semibold">
          Competência: {selectedMonth}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {stores.map(store => {
          // Calculate stats for this specific store under current selected month
          const storeLeads = filteredLeads.filter(l => l.storeName === store.name);
          const scheduled = storeLeads.filter(l => l.status === VisitStatus.AGENDADA).length;
          const pending = storeLeads.filter(l => l.status === VisitStatus.PENDENTE).length;
          const completed = storeLeads.filter(l => l.status === VisitStatus.REALIZADA).length;

          return (
            <div 
              key={store.name}
              id={`store-card-${store.name.replace(/\s+/g, "-")}`}
              onClick={() => onSelectStore(store.name)}
              className="group bg-slate-900 border border-slate-800 rounded-2xl p-6 hover:border-blue-500/40 hover:bg-slate-900/90 transition-all duration-300 cursor-pointer shadow-xl relative flex flex-col justify-between"
            >
              <div className="space-y-4">
                {/* Header */}
                <div className="flex justify-between items-start">
                  <div className="bg-blue-500/10 text-blue-400 p-2.5 rounded-xl group-hover:bg-blue-600 group-hover:text-white transition-colors duration-200">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <span className="flex items-center gap-1 text-[11px] font-mono text-slate-400 font-medium group-hover:text-blue-400 transition-colors duration-200">
                    Gerenciar <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform duration-200" />
                  </span>
                </div>

                {/* Body details */}
                <div className="space-y-1">
                  <h3 className="text-base font-sans font-semibold tracking-tight text-white group-hover:text-blue-300 transition-colors duration-200">
                    {store.name}
                  </h3>
                  <p className="text-xs text-slate-400 font-mono text-slate-500">Rede Concessionária Autorizada</p>
                </div>

                {/* Small Divider */}
                <div className="border-t border-slate-800 pt-4 grid grid-cols-2 gap-4">
                  <div className="space-y-0.5">
                    <p className="text-[10px] uppercase font-mono tracking-wider text-slate-400 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-blue-400" />
                      Agendadas
                    </p>
                    <p className="text-lg font-sans font-bold text-white">{scheduled}</p>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-[10px] uppercase font-mono tracking-wider text-slate-400 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-amber-500" />
                      Pendentes
                    </p>
                    <p className="text-lg font-sans font-bold text-white">{pending}</p>
                  </div>
                </div>

                {/* Completed Indicator bar */}
                <div className="space-y-1.5 pt-2">
                  <div className="flex justify-between items-center text-[10px] font-mono text-slate-400">
                    <span className="flex items-center gap-1">
                      <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                      Realizadas/Atendidos
                    </span>
                    <span>{completed} de {storeLeads.length} leads</span>
                  </div>
                  <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                    <div 
                      className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                      style={{ width: `${storeLeads.length > 0 ? (completed / storeLeads.length) * 100 : 0}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Total Leads Count Badge in the Footer */}
              <div className="mt-5 pt-3 border-t border-slate-800 flex justify-between items-center text-xs text-slate-400 font-mono">
                <span>Leads cadastrados:</span>
                <span className="bg-slate-800 text-slate-200 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border border-slate-700/60 font-mono">
                  {storeLeads.length} leads
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
