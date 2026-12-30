export interface TicketEvento {
  data_hora: string;
  sintoma: string | null;
  posicionamento: string;
}

export interface TicketItem {
  ticket_id: string;
  tipo_canal: string | null;
  geracao_rede: string | null;
  status: "ABERTO" | "ENCERRADO" | string;
  dias_em_aberto: number;
  primeiro_registro: string;
  ultima_atualizacao: string;
  eventos: TicketEvento[];
}

export interface LocalidadeGroup {
  localidade: string;
  total_tickets: number;
  tickets_abertos: number;
  tickets: TicketItem[];
}

export interface CalendarioEventItem {
  ticket_id: string;
  localidade: string;
  centro: string | null;
  tipo_canal: string | null;
  geracao_rede: string | null;
  sintoma: string | null;
  equipamento: string | null;
  designacao: string | null;
  status: string;
  data_inicio: string;
  data_fim_calendario: string;
  primeiro_registro_fmt: string;
  ultima_atualizacao_fmt: string;
  data_encerramento_fmt: string | null;
  dias_em_aberto: number;
  titulo_calendario: string;
  ultimo_posicionamento: string | null;
}
