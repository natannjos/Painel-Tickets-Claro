import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = (searchParams.get('status') || 'TODOS').toUpperCase();
    const canal = (searchParams.get('canal') || 'TODOS').toUpperCase();

    const query = `
      SELECT
        t.localidade,
        COUNT(DISTINCT t.ticket_id)::int AS total_tickets,
        COUNT(DISTINCT t.ticket_id) FILTER (WHERE t.status = 'ABERTO')::int AS tickets_abertos,
        json_agg(
          json_build_object(
            'ticket_id', t.ticket_id,
            'tipo_canal', t.tipo_canal,
            'geracao_rede', t.geracao_rede,
            'status', t.status,
            'dias_em_aberto', EXTRACT(DAY FROM (COALESCE(t.data_encerramento, NOW()) - t.primeiro_registro))::int,
            'primeiro_registro', TO_CHAR(t.primeiro_registro AT TIME ZONE 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI'),
            'ultima_atualizacao', TO_CHAR(t.ultima_atualizacao AT TIME ZONE 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI'),
            'eventos', COALESCE(ev.lista_eventos, '[]'::json)
          )
          ORDER BY
            CASE WHEN t.status = 'ABERTO' THEN 0 ELSE 1 END,
            t.ultima_atualizacao DESC
        ) AS tickets
      FROM tickets t
      LEFT JOIN (
        SELECT
          ticket_id,
          json_agg(
            json_build_object(
              'data_hora', TO_CHAR(data_hora_evento AT TIME ZONE 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI'),
              'sintoma', sintoma,
              'posicionamento', posicionamento
            )
            ORDER BY data_hora_evento DESC
          ) AS lista_eventos
        FROM ticket_eventos
        GROUP BY ticket_id
      ) ev ON ev.ticket_id = t.ticket_id
      WHERE ($1 = 'TODOS' OR UPPER(t.status) = $1)
        AND ($2 = 'TODOS' OR UPPER(COALESCE(t.tipo_canal, '')) = $2)
      GROUP BY t.localidade
      ORDER BY t.localidade ASC;
    `;

    const { rows } = await pool.query(query, [status, canal]);
    return NextResponse.json(rows);
  } catch (err) {
    console.error('Erro em GET /api/localidades:', err);
    return NextResponse.json({ error: 'Erro ao consultar localidades no banco.' }, { status: 500 });
  }
}
