import { NextRequest, NextResponse } from "next/server";
import { pool } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = (searchParams.get("status") || "ABERTO").toUpperCase();
    const canal = (searchParams.get("canal") || "TODOS").toUpperCase();

    const query = `
  SELECT
    ticket_id,
    localidade,
    centro,
    tipo_canal,
    geracao_rede,
    sintoma,
    equipamento,
    designacao,
    status,
    data_inicio,
    data_fim_calendario,
    primeiro_registro_fmt,
    ultima_atualizacao_fmt,
    data_encerramento_fmt,
    dias_em_aberto,
    titulo_calendario,
    ultimo_posicionamento
  FROM vw_tickets_calendario
  WHERE ($1 = 'TODOS' OR UPPER(status) = $1)
    AND ($2 = 'TODOS' OR UPPER(COALESCE(tipo_canal, '')) = $2)
  ORDER BY data_inicio DESC;
`;

    const { rows } = await pool.query(query, [status, canal]);
    return NextResponse.json(rows);
  } catch (err) {
    console.error("Erro em GET /api/calendario:", err);
    return NextResponse.json(
      { error: "Erro ao consultar vw_tickets_calendario." },
      { status: 500 },
    );
  }
}
