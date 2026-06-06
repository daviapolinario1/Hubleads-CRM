import React from "react";
import { Lead, VisitStatus, Store } from "../types";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line
} from "recharts";
import { 
  Users, Calendar as CalendarIcon, Clock, CheckCircle2, TrendingUp, BarChart3, Building2
} from "lucide-react";

interface DashboardViewProps {
  leads: Lead[];
  stores: Store[];
  selectedMonth: string;
  allMonths: string[];
}

export default function DashboardView({ leads, stores, selectedMonth, allMonths }: DashboardViewProps) {
  // Filter leads based on selected month (if any)
  const filteredLeadsByMonth = leads.filter(l => l.sheetName === selectedMonth);

  // Core Metric calculations (All time or Selected Month? Let's show Selected Month stats with toggle or current month stats)
  const totalLeads = filteredLeadsByMonth.length;
  const totalScheduled = filteredLeadsByMonth.filter(l => l.status === VisitStatus.AGENDADA).length;
  const totalPending = filteredLeadsByMonth.filter(l => l.status === VisitStatus.PENDENTE).length;
  const totalCompleted = filteredLeadsByMonth.filter(l => l.status === VisitStatus.REALIZADA).length;

  // Monthly stats for Line Chart
  const monthlyData = allMonths.map(month => {
    const monthLeads = leads.filter(l => l.sheetName === month);
    return {
      name: month,
      leads: monthLeads.length,
      Agendado: monthLeads.filter(l => l.status === VisitStatus.AGENDADA).length,
      Realizado: monthLeads.filter(l => l.status === VisitStatus.REALIZADA).length,
    };
  });

  // Store data for Bar Charts formatted for recharts
  const storeChartData = stores.map(store => {
    const storeLeadsInMonth = filteredLeadsByMonth.filter(l => l.storeName === store.name);
    return {
      name: store.name.replace(" Concessionária", ""),
      Leads: storeLeadsInMonth.length,
      Agendadas: storeLeadsInMonth.filter(l => l.status === VisitStatus.AGENDADA).length,
      Pendentes: storeLeadsInMonth.filter(l => l.status === VisitStatus.PENDENTE).length,
      Realizadas: storeLeadsInMonth.filter(l => l.status === VisitStatus.REALIZADA).length,
    };
  });

  // Render metric card
  const MetricCard = ({ title, value, subtext, icon: Icon, colorClass, borderClass }: any) => (
    <div id={`metric-${title.toLowerCase().replace(/\s+/g, "-")}`} className={`bg-slate-900 border ${borderClass || "border-slate-800"} rounded-2xl p-4 sm:p-5 md:p-6 hover:border-slate-700 transition-all duration-300 shadow-xl relative overflow-hidden`}>
      <div className="flex justify-between items-start">
        <div>
          <p className="text-[10px] sm:text-xs font-mono uppercase tracking-wider text-slate-400 mb-1">{title}</p>
          <p className="text-2xl sm:text-3xl font-sans font-bold tracking-tight text-white">{value}</p>
        </div>
        <div className={`p-2 sm:p-3 rounded-xl ${colorClass}`}>
          <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
        </div>
      </div>
      <p className="text-[10px] sm:text-xs text-slate-400 mt-3 sm:mt-4 flex items-center gap-1.5 font-mono">
        <TrendingUp className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
        <span>{subtext}</span>
      </p>
    </div>
  );

  return (
    <div id="dashboard-view-container" className="space-y-4 sm:space-y-6 animate-in fade-in duration-300">
      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <MetricCard 
          title="Total de Leads"
          value={totalLeads}
          subtext={`${totalLeads} em ${selectedMonth}`}
          icon={Users}
          colorClass="bg-blue-500/10 text-blue-400"
          borderClass="border-blue-500/15"
        />
        <MetricCard 
          title="Agendadas"
          value={totalScheduled}
          subtext="No calendário"
          icon={CalendarIcon}
          colorClass="bg-blue-600/10 text-blue-400"
          borderClass="border-blue-500/15"
        />
        <MetricCard 
          title="Pendentes"
          value={totalPending}
          subtext="Aguardando OK"
          icon={Clock}
          colorClass="bg-amber-500/10 text-amber-500"
          borderClass="border-amber-500/15"
        />
        <MetricCard 
          title="Realizadas"
          value={totalCompleted}
          subtext="Atendimentos OK"
          icon={CheckCircle2}
          colorClass="bg-emerald-500/10 text-emerald-400"
          borderClass="border-emerald-500/15"
        />
      </div>

      {/* Grid of Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        
        {/* Chart 1: Leads e Visitas por Loja */}
        <div id="chart-leads-by-store" className="bg-slate-900 border border-slate-800 p-4 sm:p-6 rounded-2xl space-y-3 sm:space-y-4 shadow-xl">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-slate-400" />
            <h3 className="text-xs sm:text-sm font-sans font-semibold text-slate-200 font-bold">Volume por Loja ({selectedMonth})</h3>
          </div>
          <div className="h-60 sm:h-72 w-full text-[10px] sm:text-xs font-mono">
            {totalLeads === 0 ? (
              <div className="flex items-center justify-center h-full text-slate-500">
                Nenhum lead encontrado neste mês.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={storeChartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="name" stroke="#64748b" tick={{ fontSize: 9 }} />
                  <YAxis stroke="#64748b" tick={{ fontSize: 9 }} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: "#0f172a", borderColor: "#1e293b", color: "#f8fafc" }}
                    itemStyle={{ color: "#cbd5e1", fontSize: 11 }}
                  />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                  <Bar dataKey="Leads" fill="#64748b" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Agendadas" fill="#3b82f6" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Realizadas" fill="#10b981" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Chart 2: Evolução Mensal */}
        <div id="chart-monthly-trends" className="bg-slate-900 border border-slate-800 p-4 sm:p-6 rounded-2xl space-y-3 sm:space-y-4 shadow-xl">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-slate-400" />
            <h3 className="text-xs sm:text-sm font-sans font-semibold text-slate-200 font-bold">Evolução Mensal de Captação e Visitas</h3>
          </div>
          <div className="h-60 sm:h-72 w-full text-[10px] sm:text-xs font-mono">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#64748b" tick={{ fontSize: 9 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 9 }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: "#0f172a", borderColor: "#1e293b", color: "#f8fafc" }}
                  itemStyle={{ color: "#cbd5e1", fontSize: 11 }}
                />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <Line type="monotone" dataKey="leads" name="Total Leads" stroke="#64748b" strokeWidth={2} activeDot={{ r: 5 }} />
                <Line type="monotone" dataKey="Agendado" name="Visitas" stroke="#3b82f6" strokeWidth={1.5} />
                <Line type="monotone" dataKey="Realizado" name="Concluídas" stroke="#10b981" strokeWidth={1.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Leads por Loja Sidebar Break-down */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        {/* Leads por Loja Table */}
        <div id="breakdown-lojas" className="bg-slate-900 border border-slate-800 p-4 sm:p-6 rounded-2xl space-y-3 shadow-xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-slate-400" />
              <h3 className="text-xs sm:text-sm font-sans font-medium text-slate-200 font-bold">Leads por Loja nesta Competência</h3>
            </div>
            <span className="text-[9px] font-mono bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full">{selectedMonth}</span>
          </div>
          <div className="divide-y divide-slate-800">
            {stores.map(store => {
              const storeLeads = filteredLeadsByMonth.filter(l => l.storeName === store.name);
              const pct = totalLeads > 0 ? (storeLeads.length / totalLeads) * 100 : 0;
              return (
                <div key={store.name} className="py-2.5 flex items-center justify-between text-xs">
                  <div className="space-y-1 w-full max-w-[75%]">
                    <p className="font-sans font-medium text-slate-200 text-xs truncate">{store.name}</p>
                    <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                      <div className="bg-blue-600 h-full rounded-full transition-all duration-300" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <div className="text-right font-mono text-slate-100 shrink-0 pl-2">
                    <p className="font-bold text-xs">{storeLeads.length}</p>
                    <p className="text-[9px] text-slate-500">{pct.toFixed(0)}%</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Volume de Competência por Mês */}
        <div id="breakdown-meses" className="bg-slate-900 border border-slate-800 p-4 sm:p-6 rounded-2xl space-y-3 shadow-xl">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-slate-400" />
            <h3 className="text-xs sm:text-sm font-sans font-medium text-slate-200 font-bold">Evolução Mensal</h3>
          </div>
          <div className="divide-y divide-slate-800">
            {allMonths.map(month => {
              const monthLeads = leads.filter(l => l.sheetName === month);
              const sched = monthLeads.filter(l => l.status === VisitStatus.AGENDADA).length;
              const pend = monthLeads.filter(l => l.status === VisitStatus.PENDENTE).length;
              return (
                <div key={month} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-sans font-semibold text-blue-400 text-xs">{month}</p>
                    <p className="text-[9px] text-slate-500 font-mono">
                      {sched} agendadas • {pend} pendentes
                    </p>
                  </div>
                  <span className="font-mono bg-slate-800/80 text-slate-350 px-2 py-0.5 rounded border border-slate-700/30 text-xs font-semibold shrink-0">
                    {monthLeads.length} leads
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
