import React, { useState } from "react";
import { Lead, VisitStatus } from "../types";
import { getVisitProximityLabel, getBrasiliaDate, formatBrasiliaISODate } from "../lib/utils";
import { 
  Calendar as CalendarIcon, ChevronLeft, ChevronRight, 
  MapPin, Clock, Hash, ExternalLink, CalendarDays, CheckSquare
} from "lucide-react";

interface CalendarioViewProps {
  leads: Lead[];
  selectedMonth: string;
}

type CalendarMode = "month" | "week" | "day";

export default function CalendarioView({ leads, selectedMonth }: CalendarioViewProps) {
  // Navigation anchors around current real date aligned with Brasília timezone
  const [currentDate, setCurrentDate] = useState<Date>(getBrasiliaDate());
  const [calendarMode, setCalendarMode] = useState<CalendarMode>("month");
  const [activeEvent, setActiveEvent] = useState<Lead | null>(null);

  const todayStr = formatBrasiliaISODate();

  // Format Helper
  const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

  const handlePrev = () => {
    const nextDate = new Date(currentDate);
    if (calendarMode === "month") {
      nextDate.setMonth(currentDate.getMonth() - 1);
    } else if (calendarMode === "week") {
      nextDate.setDate(currentDate.getDate() - 7);
    } else {
      nextDate.setDate(currentDate.getDate() - 1);
    }
    setCurrentDate(nextDate);
  };

  const handleNext = () => {
    const nextDate = new Date(currentDate);
    if (calendarMode === "month") {
      nextDate.setMonth(currentDate.getMonth() + 1);
    } else if (calendarMode === "week") {
      nextDate.setDate(currentDate.getDate() + 7);
    } else {
      nextDate.setDate(currentDate.getDate() + 1);
    }
    setCurrentDate(nextDate);
  };

  const getEventProximityColor = (lead: Lead) => {
    const prox = getVisitProximityLabel(lead.date, lead.status);
    if (lead.status === VisitStatus.REALIZADA) {
      return "border-l-4 border-sky-500 bg-sky-500/10 text-sky-300";
    }
    if (prox === "proxima") {
      return "border-l-4 border-amber-500 bg-amber-500/10 text-amber-300"; // Laranja (Visit next 3 days)
    }
    if (prox === "pendente") {
      return "border-l-4 border-rose-500 bg-rose-500/10 text-rose-300"; // Vermelho
    }
    return "border-l-4 border-emerald-500 bg-emerald-500/10 text-emerald-300"; // Verde (Scheduled)
  };

  const getDotColor = (lead: Lead) => {
    const prox = getVisitProximityLabel(lead.date, lead.status);
    if (lead.status === VisitStatus.REALIZADA) return "bg-sky-400";
    if (prox === "proxima") return "bg-amber-400"; // Laranja
    if (prox === "pendente") return "bg-rose-400"; // Vermelho
    return "bg-emerald-400"; // Verde
  };

  // Convert "YYYY-MM-DD" style to true compare date components
  const isSameDay = (dateStr: string, compDate: Date) => {
    if (!dateStr) return false;
    const [y, m, d] = dateStr.split("-").map(Number);
    return compDate.getFullYear() === y && compDate.getMonth() === m - 1 && compDate.getDate() === d;
  };

  // Build Monthly Grid Days
  const renderMonthlyGrid = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const daysInMonth = getDaysInMonth(year, month);
    const firstDayIndex = getFirstDayOfMonth(year, month); // 0 = Sunday, 1 = Monday,...
    
    // Shift so Mon is index 0 if preferred, but Sunday = 0 works cleanly
    const gridCells = [];
    
    // Previous Month padding days
    const prevMonthDaysCount = getDaysInMonth(year, month - 1);
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      gridCells.push({
        day: prevMonthDaysCount - i,
        isCurrentMonth: false,
        date: new Date(year, month - 1, prevMonthDaysCount - i)
      });
    }

    // Active Month days
    for (let day = 1; day <= daysInMonth; day++) {
      gridCells.push({
        day,
        isCurrentMonth: true,
        date: new Date(year, month, day)
      });
    }

    // Next Month padding days
    const totalCurrentCells = gridCells.length;
    const nextPaddingNeeded = 42 - totalCurrentCells; // 6 rows standard calendar
    for (let day = 1; day <= nextPaddingNeeded; day++) {
      gridCells.push({
        day,
        isCurrentMonth: false,
        date: new Date(year, month + 1, day)
      });
    }

    const weekdays = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

    return (
      <div className="space-y-2">
        {/* Day label row */}
        <div className="grid grid-cols-7 text-center text-[10px] font-mono uppercase text-slate-400 tracking-wider font-semibold border-b border-slate-800 pb-2">
          {weekdays.map(d => <div key={d}>{d}</div>)}
        </div>

        {/* Calendar Day boxes */}
        <div className="grid grid-cols-7 bg-slate-800 gap-[1px] rounded-2xl overflow-hidden border border-slate-800 shadow-2xl">
          {gridCells.map((cell, idx) => {
            const dayLeads = leads.filter(l => isSameDay(l.date, cell.date));
            const isToday = isSameDay(todayStr, cell.date);

            return (
              <div 
                key={idx}
                className={`min-h-[95px] p-2.5 flex flex-col justify-between transition-colors ${
                  cell.isCurrentMonth ? "bg-slate-900" : "bg-slate-950 text-slate-700"
                } ${isToday ? "ring-1 ring-inset ring-blue-500 bg-blue-500/5" : ""}`}
              >
                {/* Day Number */}
                <div className="flex justify-between items-center">
                  <span className={`text-xs font-mono font-medium ${
                    isToday ? "text-blue-400 font-bold bg-blue-500/10 w-6 h-6 rounded-full flex items-center justify-center border border-blue-500/30" : "text-slate-300"
                  }`}>
                    {cell.day}
                  </span>
                  {dayLeads.length > 0 && (
                    <span className="text-[10px] font-mono bg-slate-800 px-1.5 py-0.5 rounded text-slate-300 font-semibold">
                      {dayLeads.length}L
                    </span>
                  )}
                </div>

                {/* Day events visual tag list */}
                <div className="mt-2 space-y-1 overflow-hidden">
                  {dayLeads.slice(0, 3).map(lead => {
                    const statusClass = getEventProximityColor(lead);
                    return (
                      <div 
                        key={lead.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveEvent(lead);
                        }}
                        className={`truncate text-[9px] font-sans px-1.5 py-0.5 rounded cursor-pointer border border-slate-800/40 transition hover:filter hover:brightness-110 ${statusClass}`}
                        title={`${lead.storeName}: ${lead.name}`}
                      >
                        {lead.name.split(" ")[0]} ({lead.eventNo})
                      </div>
                    );
                  })}
                  {dayLeads.length > 3 && (
                    <div className="text-[8px] font-mono text-slate-500 text-center font-semibold">
                      + {dayLeads.length - 3} mais
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // Build Weekly Grid Days
  const renderWeeklyGrid = () => {
    // Calculate Monday of the current selectedDate week
    const currentDayOfWeek = currentDate.getDay();
    const monday = new Date(currentDate);
    monday.setDate(currentDate.getDate() - currentDayOfWeek + (currentDayOfWeek === 0 ? -6 : 1)); // adjust when Sunday was chosen

    const days = [];
    for (let i = 0; i < 7; i++) {
      const day = new Date(monday);
      day.setDate(monday.getDate() + i);
      days.push(day);
    }

    const weekdayLabels = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];

    return (
      <div className="grid grid-cols-1 md:grid-cols-7 gap-3 text-xs">
        {days.map((dayDate, idx) => {
          const dayLeads = leads.filter(l => isSameDay(l.date, dayDate));
          const isToday = isSameDay(todayStr, dayDate);

          return (
            <div 
              key={idx}
              className={`bg-slate-900 border rounded-2xl p-4 flex flex-col min-h-[300px] justify-between shadow-lg transition-all ${
                isToday ? "border-blue-500 ring-1 ring-blue-500/20 bg-slate-900/90" : "border-slate-800"
              }`}
            >
              <div className="border-b border-slate-800 pb-2 text-center">
                <p className="text-[10px] text-slate-400 font-mono uppercase tracking-wider font-bold">
                  {weekdayLabels[idx]}
                </p>
                <p className={`text-lg font-mono font-bold mt-1 ${isToday ? "text-blue-400" : "text-white"}`}>
                  {dayDate.getDate()}
                </p>
              </div>

              {/* Day Events Stack */}
              <div className="flex-1 mt-3 space-y-2 overflow-y-auto max-h-[220px] scrollbar-thin">
                {dayLeads.length === 0 ? (
                  <p className="text-[10px] text-slate-600 text-center font-mono py-12">Sem visitas</p>
                ) : (
                  dayLeads.map(lead => (
                    <div 
                      key={lead.id}
                      onClick={() => setActiveEvent(lead)}
                      className={`p-2 rounded-lg border border-slate-800 cursor-pointer hover:border-blue-500/50 transition-colors flex flex-col justify-between select-none ${getEventProximityColor(lead)}`}
                    >
                      <p className="font-sans font-semibold text-[10px] text-white truncate">{lead.name}</p>
                      <div className="flex items-center justify-between mt-1 text-[8px] font-mono text-slate-400">
                        <span>{lead.eventNo}</span>
                        <span className="truncate max-w-[50px]">{lead.storeName.replace(" Concessionária", "")}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  // Build Daily Grid view
  const renderDailyGrid = () => {
    const dayLeads = leads.filter(l => isSameDay(l.date, currentDate));
    const isToday = isSameDay(todayStr, currentDate);

    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl">
        <div className="flex justify-between items-center border-b border-slate-800 pb-4">
          <div>
            <span className="text-[9px] uppercase font-mono tracking-wider font-bold text-slate-400">Dia Selecionado</span>
            <h3 className="text-base font-sans font-bold text-white mt-1">
              {currentDate.toLocaleDateString("pt-BR", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
            </h3>
          </div>
          {isToday && (
            <span className="bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-mono font-bold px-3 py-1 rounded-full">
              Hoje
            </span>
          )}
        </div>

        {/* Visitas Column list */}
        <div className="space-y-3">
          {dayLeads.length === 0 ? (
            <div className="py-20 text-center text-slate-500 text-xs font-mono bg-slate-950/20 rounded-xl border border-slate-800/50">
              <CalendarIcon className="w-8 h-8 mx-auto text-slate-600 mb-2" />
              Nenhuma visita agendada nesta data.
            </div>
          ) : (
            dayLeads.map(lead => (
              <div 
                key={lead.id}
                onClick={() => setActiveEvent(lead)}
                className={`p-4 rounded-xl border border-slate-800 cursor-pointer hover:border-blue-500/50 hover:bg-slate-900/60 transition-colors relative ${getEventProximityColor(lead)}`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-1">
                    <p className="font-sans text-xs font-bold text-white flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${getDotColor(lead)}`} />
                      {lead.name}
                    </p>
                    <p className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-blue-400" />
                      {lead.storeName}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-[10px] font-mono">
                    <span className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded border border-slate-700 font-bold">
                      {lead.eventNo}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-semibold border ${
                      lead.status === VisitStatus.AGENDADA 
                        ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" 
                        : lead.status === VisitStatus.REALIZADA 
                          ? "bg-sky-500/10 text-sky-400 border-sky-500/20"
                          : "bg-rose-500/10 text-rose-400 border-rose-500/20"
                    }`}>
                      {lead.status}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  };

  // Label for current date view header title
  const renderCalendarTitle = () => {
    if (calendarMode === "month") {
      return currentDate.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
    } else if (calendarMode === "week") {
      // Show Mon to Sun week label
      const currentDayOfWeek = currentDate.getDay();
      const mon = new Date(currentDate);
      mon.setDate(currentDate.getDate() - currentDayOfWeek + (currentDayOfWeek === 0 ? -6 : 1));
      const sun = new Date(mon);
      sun.setDate(mon.getDate() + 6);
      return `${mon.getDate()} - ${sun.getDate()} ${mon.toLocaleDateString("pt-BR", { month: "short", year: "numeric" })}`;
    } else {
      return currentDate.toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
    }
  };

  return (
    <div id="calendar-view-parent" className="space-y-6 animate-in fade-in duration-300">
      
      {/* Calendar Controller Header row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Toggle Mode selectors */}
        <div className="flex bg-slate-950 border border-slate-800 p-0.5 rounded-lg text-xs font-mono w-fit">
          <button 
            onClick={() => setCalendarMode("month")}
            className={`px-3 py-1.5 rounded-md cursor-pointer transition ${calendarMode === "month" ? "bg-blue-600 text-white font-semibold" : "text-slate-400 hover:text-white"}`}
          >
            Mensal
          </button>
          <button 
            onClick={() => setCalendarMode("week")}
            className={`px-3 py-1.5 rounded-md cursor-pointer transition ${calendarMode === "week" ? "bg-blue-600 text-white font-semibold" : "text-slate-400 hover:text-white"}`}
          >
            Semanal
          </button>
          <button 
            onClick={() => setCalendarMode("day")}
            className={`px-3 py-1.5 rounded-md cursor-pointer transition ${calendarMode === "day" ? "bg-blue-600 text-white font-semibold" : "text-slate-400 hover:text-white"}`}
          >
            Diário
          </button>
        </div>

        {/* Date navigators */}
        <div className="flex items-center gap-3">
          <button 
            onClick={handlePrev}
            className="p-2 bg-slate-900 border border-slate-800 rounded-lg text-slate-400 hover:text-white cursor-pointer transition hover:bg-slate-800"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <h3 className="text-sm font-sans font-bold text-white min-w-[130px] text-center capitalize">
            {renderCalendarTitle()}
          </h3>
          <button 
            onClick={handleNext}
            className="p-2 bg-slate-900 border border-slate-800 rounded-lg text-slate-400 hover:text-white cursor-pointer transition hover:bg-slate-800"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          
          {/* Back to default view button */}
          <button 
            onClick={() => setCurrentDate(getBrasiliaDate())}
            className="px-2.5 py-2 bg-slate-800 border border-slate-700 text-[10px] text-slate-300 rounded-md font-mono hover:text-white hover:bg-slate-750 transition cursor-pointer"
          >
            Hoje ({getBrasiliaDate().toLocaleDateString("pt-BR", { day: '2-digit', month: '2-digit' })})
          </button>
        </div>
      </div>

      {/* Grid rendering based on selected mode */}
      <div id="calendar-canvas-workspace">
        {calendarMode === "month" && renderMonthlyGrid()}
        {calendarMode === "week" && renderWeeklyGrid()}
        {calendarMode === "day" && renderDailyGrid()}
      </div>

      {/* Legenda do Calendário */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-wrap gap-4 text-[10px] font-mono shadow-md">
        <span className="text-slate-400 font-bold uppercase">Legenda:</span>
        <span className="flex items-center gap-1.5 text-emerald-400">
          <span className="w-2.5 h-2.5 bg-emerald-400 rounded-sm" /> Visita Agendada
        </span>
        <span className="flex items-center gap-1.5 text-rose-400">
          <span className="w-2.5 h-2.5 bg-rose-400 rounded-sm" /> Visita Pendente
        </span>
        <span className="flex items-center gap-1.5 text-amber-400">
          <span className="w-2.5 h-2.5 bg-amber-400 rounded-sm" /> Visita Próxima (Próximos 3 dias)
        </span>
        <span className="flex items-center gap-1.5 text-sky-400">
          <span className="w-2.5 h-2.5 bg-sky-400 rounded-sm" /> Visita Concluída / Realizada
        </span>
      </div>

      {/* Event Inspect Tooltip Modal */}
      {activeEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-sm w-full overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-950/40">
              <span className="text-[10px] uppercase font-mono tracking-wider font-bold text-blue-400 flex items-center gap-1">
                <CalendarDays className="w-3.5 h-3.5" /> Detalhes do Agendamento
              </span>
              <button 
                onClick={() => setActiveEvent(null)}
                className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800 transition cursor-pointer text-xs font-mono"
              >
                [Fechar]
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="space-y-1">
                <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Cliente / Lead</p>
                <h4 className="font-sans font-bold text-base text-white">{activeEvent.name}</h4>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                <div className="space-y-1 bg-slate-950/45 p-2 rounded-lg border border-slate-800">
                  <p className="text-[9px] text-slate-400 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-blue-400" /> Concessionária
                  </p>
                  <p className="text-white font-sans font-medium mt-0.5 truncate">{activeEvent.storeName}</p>
                </div>
                <div className="space-y-1 bg-slate-950/45 p-2 rounded-lg border border-slate-800">
                  <p className="text-[9px] text-slate-400 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-blue-400" /> Data Visita
                  </p>
                  <p className="text-white font-medium mt-0.5">
                    {new Date(activeEvent.date + "T00:00:00").toLocaleDateString("pt-BR")}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                <div className="space-y-1 bg-slate-950/45 p-2 rounded-lg border border-slate-800">
                  <p className="text-[9px] text-slate-400 flex items-center gap-1">
                    <Hash className="w-3 h-3 text-blue-400" /> Nº Evento
                  </p>
                  <p className="text-white mt-0.5">{activeEvent.eventNo}</p>
                </div>
                <div className="space-y-1 bg-slate-950/45 p-2 rounded-lg border border-slate-800">
                  <p className="text-[9px] text-slate-400 flex items-center gap-1">
                    <CheckSquare className="w-3 h-3 text-blue-400" /> Status
                  </p>
                  <p className="text-white mt-0.5 flex items-center gap-1">
                    <span className={`w-2 h-2 rounded-full ${getDotColor(activeEvent)}`} />
                    {activeEvent.status}
                  </p>
                </div>
              </div>

              {activeEvent.link && (
                <div className="pt-2">
                  <a 
                    href={activeEvent.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full text-center inline-flex items-center justify-center gap-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-sans text-xs font-semibold rounded-lg shadow-md hover:shadow-blue-500/10 cursor-pointer transition select-none"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Abrir hyperlink do cliente
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
