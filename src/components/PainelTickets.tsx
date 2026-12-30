"use client";

import { useEffect, useMemo, useState } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";
import ptBrLocale from "@fullcalendar/core/locales/pt-br";
import {
  Calendar as CalendarIcon,
  ChevronRight,
  MapPin,
  Moon,
  RefreshCw,
  Search,
  Sun,
  X,
} from "lucide-react";
import type {
  CalendarioEventItem,
  LocalidadeGroup,
  TicketEvento,
} from "@/types/tickets";

const CANAIS = ["TODOS", "MPLS", "E1", "VSAT", "DETERMINISTICO"];

const COR_CANAL: Record<string, string> = {
  MPLS: "#2563eb",
  E1: "#d97706",
  VSAT: "#7c3aed",
  DETERMINISTICO: "#0d9488",
};
const BADGE_CANAL: Record<string, string> = {
  MPLS: "bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300",
  E1: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
  VSAT: "bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-300",
  DETERMINISTICO:
    "bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-300",
};
export default function PainelTickets() {
  const [tab, setTab] = useState<"localidades" | "calendario">("localidades");
  const [status, setStatus] = useState<"ABERTO" | "ENCERRADO" | "TODOS">(
    "ABERTO",
  );
  const [canal, setCanal] = useState<string>("TODOS");
  const [busca, setBusca] = useState<string>("");
  const [theme, setTheme] = useState<"light" | "dark">("light");

  const [localidades, setLocalidades] = useState<LocalidadeGroup[]>([]);
  const [eventosCalendario, setEventosCalendario] = useState<
    CalendarioEventItem[]
  >([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [erro, setErro] = useState<string | null>(null);

  const [ticketSelecionado, setTicketSelecionado] =
    useState<CalendarioEventItem | null>(null);
  const [eventosDrawer, setEventosDrawer] = useState<TicketEvento[]>([]);
  const [loadingDrawer, setLoadingDrawer] = useState<boolean>(false);
  const [hoveredTicketId, setHoveredTicketId] = useState<string | null>(null);
  useEffect(() => {
    const saved = localStorage.getItem("painel-theme") as
      | "light"
      | "dark"
      | null;
    const initial = saved || "light";
    setTheme(initial);
    document.documentElement.classList.toggle("dark", initial === "dark");
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("painel-theme", next);
    document.documentElement.classList.toggle("dark", next === "dark");
  }

  async function carregarDados() {
    setLoading(true);
    setErro(null);
    try {
      const params = new URLSearchParams({ status, canal });
      const [resLoc, resCal] = await Promise.all([
        fetch(`/api/localidades?${params.toString()}`, { cache: "no-store" }),
        fetch(`/api/calendario?${params.toString()}`, { cache: "no-store" }),
      ]);

      if (!resLoc.ok || !resCal.ok) {
        throw new Error("Falha ao carregar dados do PostgreSQL.");
      }

      const [dataLoc, dataCal] = await Promise.all([
        resLoc.json(),
        resCal.json(),
      ]);
      setLocalidades(dataLoc);
      setEventosCalendario(dataCal);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro desconhecido");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    carregarDados();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, canal]);

  async function abrirDrawerTicket(item: CalendarioEventItem) {
    setTicketSelecionado(item);
    setEventosDrawer([]);
    setLoadingDrawer(true);
    try {
      const res = await fetch(
        `/api/tickets/${encodeURIComponent(item.ticket_id)}/eventos`,
        {
          cache: "no-store",
        },
      );
      if (res.ok) {
        const data = await res.json();
        setEventosDrawer(data);
      }
    } finally {
      setLoadingDrawer(false);
    }
  }

  const localidadesFiltradas = useMemo(() => {
    const q = busca.trim().toLowerCase();
    if (!q) return localidades;

    return localidades
      .map((loc) => {
        const matchLoc = loc.localidade.toLowerCase().includes(q);
        const ticketsFiltrados = loc.tickets.filter((t) => {
          if (matchLoc) return true;
          if (t.ticket_id.toLowerCase().includes(q)) return true;
          return t.eventos.some((ev) =>
            (ev.posicionamento || "").toLowerCase().includes(q),
          );
        });
        if (ticketsFiltrados.length === 0) return null;
        return {
          ...loc,
          total_tickets: ticketsFiltrados.length,
          tickets_abertos: ticketsFiltrados.filter((t) => t.status === "ABERTO")
            .length,
          tickets: ticketsFiltrados,
        };
      })
      .filter((item): item is LocalidadeGroup => item !== null);
  }, [localidades, busca]);

  const calendarEvents = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return eventosCalendario
      .filter((item) => {
        if (!q) return true;
        return (
          item.localidade.toLowerCase().includes(q) ||
          item.ticket_id.toLowerCase().includes(q) ||
          (item.ultimo_posicionamento || "").toLowerCase().includes(q)
        );
      })
      .map((item) => {
        const isAberto = item.status === "ABERTO";
        const cor = isAberto
          ? COR_CANAL[(item.tipo_canal || "").toUpperCase()] || "#2563eb"
          : "#71717a";
        return {
          id: item.ticket_id,
          title: item.titulo_calendario,
          start: item.data_inicio,
          end: item.data_fim_calendario,
          borderColor: cor,
          backgroundColor: "transparent",
          classNames:
            hoveredTicketId === item.ticket_id ? ["ticket-hovered"] : [],
          extendedProps: item,
        };
      });
  }, [eventosCalendario, busca, hoveredTicketId]);

  const totalTickets = useMemo(
    () => localidadesFiltradas.reduce((acc, l) => acc + l.total_tickets, 0),
    [localidadesFiltradas],
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      {/* Cabeçalho */}
      <header className="mb-6 flex flex-col gap-4 border-b border-zinc-200 pb-5 dark:border-zinc-800 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            Tickets Claro — SATEC
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Monitoramento e rastreabilidade de bilhetes Claro em tempo real
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setTab("localidades")}
            className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition ${
              tab === "localidades"
                ? "bg-blue-600 text-white shadow-sm"
                : "border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
            }`}
          >
            <MapPin className="h-4 w-4" />
            Localidades
          </button>
          <button
            onClick={() => setTab("calendario")}
            className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition ${
              tab === "calendario"
                ? "bg-blue-600 text-white shadow-sm"
                : "border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
            }`}
          >
            <CalendarIcon className="h-4 w-4" />
            Calendário
          </button>
          <button
            onClick={carregarDados}
            title="Atualizar dados"
            className="inline-flex items-center justify-center rounded-md border border-zinc-200 bg-white p-2 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>
          <button
            onClick={toggleTheme}
            title={
              theme === "dark"
                ? "Mudar para tema claro"
                : "Mudar para tema escuro"
            }
            className="inline-flex items-center justify-center rounded-md border border-zinc-200 bg-white p-2 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
        </div>
      </header>

      {/* Barra de filtros */}
      <section className="mb-6 flex flex-col gap-3 rounded-lg border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900/50 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400 dark:text-zinc-500" />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por localidade, nº do ticket ou texto do posicionamento..."
            className="w-full rounded-md border border-zinc-300 bg-white py-1.5 pl-9 pr-3 text-sm text-zinc-900 placeholder-zinc-400 focus:border-blue-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder-zinc-500"
          />
        </div>

        <select
          value={status}
          onChange={(e) =>
            setStatus(e.target.value as "ABERTO" | "ENCERRADO" | "TODOS")
          }
          className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm text-zinc-900 focus:border-blue-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
        >
          <option value="ABERTO">Status: Abertos</option>
          <option value="ENCERRADO">Status: Encerrados</option>
          <option value="TODOS">Status: Todos</option>
        </select>

        <select
          value={canal}
          onChange={(e) => setCanal(e.target.value)}
          className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm text-zinc-900 focus:border-blue-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
        >
          {CANAIS.map((c) => (
            <option key={c} value={c}>
              Canal: {c === "TODOS" ? "Todos" : c}
            </option>
          ))}
        </select>

        <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 sm:ml-2">
          {localidadesFiltradas.length} localidade(s) • {totalTickets} ticket(s)
        </span>
      </section>

      {erro && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200">
          {erro}
        </div>
      )}

      {/* Conteúdo */}
      {tab === "localidades" ? (
        <div className="space-y-3">
          {loading ? (
            <p className="py-12 text-center text-sm text-zinc-500 dark:text-zinc-400">
              Carregando tickets...
            </p>
          ) : localidadesFiltradas.length === 0 ? (
            <p className="py-12 text-center text-sm text-zinc-500 dark:text-zinc-400">
              Nenhum ticket encontrado com os filtros atuais.
            </p>
          ) : (
            localidadesFiltradas.map((loc) => (
              <details
                key={loc.localidade}
                className="group rounded-lg border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900/40"
              >
                {/* NÍVEL 1: LOCALIDADE */}
                <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 font-medium transition hover:bg-zinc-50 dark:hover:bg-zinc-900/80">
                  <div className="flex items-center gap-2">
                    <ChevronRight className="h-4 w-4 text-zinc-400 transition group-open:rotate-90 dark:text-zinc-500" />
                    <span className="text-zinc-900 dark:text-zinc-100">
                      {loc.localidade}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    {loc.tickets_abertos > 0 && (
                      <span className="rounded-md bg-amber-100 px-2 py-0.5 font-medium text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                        {loc.tickets_abertos} aberto(s)
                      </span>
                    )}
                    <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                      {loc.total_tickets} ticket(s)
                    </span>
                  </div>
                </summary>

                {/* NÍVEL 2: TICKETS */}
                <div className="space-y-2 border-t border-zinc-200 bg-zinc-50/50 p-3 dark:border-zinc-800 dark:bg-transparent">
                  {loc.tickets.map((t) => (
                    <details
                      key={t.ticket_id}
                      className="group/ticket rounded-md border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950/70"
                    >
                      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 px-3 py-2 text-sm transition hover:bg-zinc-50 dark:hover:bg-zinc-900/60">
                        <ChevronRight className="h-4 w-4 text-zinc-400 transition group-open/ticket:rotate-90 dark:text-zinc-500" />
                        <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                          #{t.ticket_id}
                        </span>
                        {t.tipo_canal && (
                          <span className="rounded bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                            {t.tipo_canal}
                          </span>
                        )}
                        <span
                          className={`rounded px-2 py-0.5 text-xs font-medium ${
                            t.status === "ABERTO"
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
                              : "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                          }`}
                        >
                          {t.status} • {t.dias_em_aberto}d
                        </span>
                        <span className="ml-auto text-xs text-zinc-500 dark:text-zinc-400">
                          Última atualização: {t.ultima_atualizacao}
                        </span>
                      </summary>

                      {/* NÍVEL 3: TODOS OS POSICIONAMENTOS */}
                      <div className="divide-y divide-zinc-200 border-t border-zinc-200 px-4 py-2 dark:divide-zinc-800/80 dark:border-zinc-800">
                        {t.eventos.length === 0 ? (
                          <p className="py-2 text-xs text-zinc-500">
                            Nenhum posicionamento registrado.
                          </p>
                        ) : (
                          t.eventos.map((ev, idx) => (
                            <div key={idx} className="py-2.5 text-sm">
                              <div className="mb-1 flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                                <span className="font-mono font-medium text-zinc-700 dark:text-zinc-300">
                                  {ev.data_hora}
                                </span>
                                {ev.sintoma && (
                                  <>
                                    <span>•</span>
                                    <span>{ev.sintoma}</span>
                                  </>
                                )}
                              </div>
                              <p className="whitespace-pre-wrap leading-relaxed text-zinc-800 dark:text-zinc-200">
                                {ev.posicionamento}
                              </p>
                            </div>
                          ))
                        )}
                      </div>
                    </details>
                  ))}
                </div>
              </details>
            ))
          )}
        </div>
      ) : (
        <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/40">
          <FullCalendar
            plugins={[dayGridPlugin, interactionPlugin]}
            initialView="dayGridMonth"
            locale={ptBrLocale}
            height="auto"
            dayMaxEvents={4}
            // eventDisplay="block"
            events={calendarEvents}
            headerToolbar={{
              left: "prev,next today",
              center: "title",
              right: "dayGridMonth,dayGridWeek",
            }}
            eventMouseEnter={(info) => setHoveredTicketId(info.event.id)}
            eventMouseLeave={() => setHoveredTicketId(null)}
            eventClick={(info) => {
              const item = info.event.extendedProps as CalendarioEventItem;
              abrirDrawerTicket(item);
            }}
          />
          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-zinc-600 dark:text-zinc-400">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-blue-600" /> MPLS
              (Aberto)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-amber-600" /> E1
              (Aberto)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-violet-600" /> VSAT
              (Aberto)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-teal-600" />{" "}
              Determinístico (Aberto)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-zinc-500" /> Encerrado
            </span>
          </div>
        </div>
      )}

      {/* Drawer lateral com histórico do ticket clicado no calendário */}
      {ticketSelecionado && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px] dark:bg-black/60"
          onClick={() => setTicketSelecionado(null)}
        >
          <div
            className="flex h-full w-full max-w-lg flex-col border-l border-zinc-200 bg-white p-5 shadow-2xl dark:border-zinc-800 dark:bg-zinc-950"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Cabeçalho do Drawer com badges coloridas e botão fechar */}
            <div className="mb-4 flex items-start justify-between border-b border-zinc-200 pb-3 dark:border-zinc-800">
              <div>
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  {ticketSelecionado.localidade} • #
                  {ticketSelecionado.ticket_id}
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                  {ticketSelecionado.tipo_canal && (
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-medium ${
                        BADGE_CANAL[
                          (ticketSelecionado.tipo_canal || "").toUpperCase()
                        ] ||
                        "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                      }`}
                    >
                      {ticketSelecionado.tipo_canal}
                    </span>
                  )}
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-medium ${
                      ticketSelecionado.status === "ABERTO"
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
                        : "bg-cyan-100 text-cyan-800 dark:bg-cyan-500/20 dark:text-cyan-300"
                    }`}
                  >
                    {ticketSelecionado.status}
                  </span>
                  <span className="text-zinc-500 dark:text-zinc-400">
                    • {ticketSelecionado.dias_em_aberto} dia(s)
                  </span>
                </div>
              </div>
              <button
                onClick={() => setTicketSelecionado(null)}
                className="rounded p-1 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Quadro de detalhes do ticket */}
            <div className="mb-4 grid grid-cols-[130px_1fr] items-center gap-y-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs dark:border-zinc-800 dark:bg-zinc-900/60">
              <span className="font-medium text-zinc-500 dark:text-zinc-400">
                Localidade
              </span>
              <span className="text-zinc-900 dark:text-zinc-100">
                {ticketSelecionado.localidade}
              </span>

              <span className="font-medium text-zinc-500 dark:text-zinc-400">
                Tipo de canal
              </span>
              <div>
                <span
                  className={`inline-block rounded-full px-2 py-0.5 font-medium ${
                    BADGE_CANAL[
                      (ticketSelecionado.tipo_canal || "").toUpperCase()
                    ] ||
                    "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                  }`}
                >
                  {ticketSelecionado.tipo_canal || "—"}
                </span>
              </div>

              <span className="font-medium text-zinc-500 dark:text-zinc-400">
                Status
              </span>
              <div>
                <span
                  className={`inline-block rounded-full px-2 py-0.5 font-medium ${
                    ticketSelecionado.status === "ABERTO"
                      ? "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
                      : "bg-cyan-100 text-cyan-800 dark:bg-cyan-500/20 dark:text-cyan-300"
                  }`}
                >
                  {ticketSelecionado.status}
                </span>
              </div>

              <span className="font-medium text-zinc-500 dark:text-zinc-400">
                Centro
              </span>
              <span className="text-zinc-900 dark:text-zinc-100">
                {ticketSelecionado.centro || "—"}
              </span>

              <span className="font-medium text-zinc-500 dark:text-zinc-400">
                Sintoma
              </span>
              <span className="text-zinc-900 dark:text-zinc-100">
                {ticketSelecionado.sintoma || "—"}
              </span>

              <span className="font-medium text-zinc-500 dark:text-zinc-400">
                Primeiro registro
              </span>
              <span className="font-mono text-zinc-900 dark:text-zinc-100">
                {ticketSelecionado.primeiro_registro_fmt || "—"}
              </span>

              <span className="font-medium text-zinc-500 dark:text-zinc-400">
                Última atualização
              </span>
              <span className="font-mono text-zinc-900 dark:text-zinc-100">
                {ticketSelecionado.ultima_atualizacao_fmt || "—"}
              </span>

              {ticketSelecionado.data_encerramento_fmt && (
                <>
                  <span className="font-medium text-zinc-500 dark:text-zinc-400">
                    Encerramento
                  </span>
                  <span className="font-mono text-zinc-900 dark:text-zinc-100">
                    {ticketSelecionado.data_encerramento_fmt}
                  </span>
                </>
              )}

              {ticketSelecionado.equipamento && (
                <>
                  <span className="font-medium text-zinc-500 dark:text-zinc-400">
                    Equipamento
                  </span>
                  <span className="text-zinc-900 dark:text-zinc-100">
                    {ticketSelecionado.equipamento}
                  </span>
                </>
              )}

              {ticketSelecionado.designacao && (
                <>
                  <span className="font-medium text-zinc-500 dark:text-zinc-400">
                    Designação
                  </span>
                  <span className="text-zinc-900 dark:text-zinc-100">
                    {ticketSelecionado.designacao}
                  </span>
                </>
              )}
            </div>

            <div className="flex-1 divide-y divide-zinc-200 overflow-y-auto pr-1 dark:divide-zinc-800">
              {loadingDrawer ? (
                <p className="py-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
                  Carregando histórico...
                </p>
              ) : eventosDrawer.length === 0 ? (
                <p className="py-6 text-center text-sm text-zinc-500">
                  Nenhum evento encontrado para este ticket.
                </p>
              ) : (
                eventosDrawer.map((ev, idx) => (
                  <div key={idx} className="py-3 text-sm">
                    <div className="mb-1 flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                      <span className="font-mono font-medium text-zinc-700 dark:text-zinc-300">
                        {ev.data_hora}
                      </span>
                      {ev.sintoma && (
                        <>
                          <span>•</span>
                          <span>{ev.sintoma}</span>
                        </>
                      )}
                    </div>
                    <p className="whitespace-pre-wrap leading-relaxed text-zinc-800 dark:text-zinc-200">
                      {ev.posicionamento}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
