import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  context: { params: { id: string } }
) {
  try {
    const ticketId = context.params.id;
    const query = `
      SELECT
        TO_CHAR(data_hora_evento AT TIME ZONE 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI') AS data_hora,
        sintoma,
        posicionamento
      FROM ticket_eventos
      WHERE ticket_id = $1
      ORDER BY data_hora_evento DESC;
    `;
    const { rows } = await pool.query(query, [ticketId]);
    return NextResponse.json(rows);
  } catch (err) {
    console.error('Erro em GET /api/tickets/[id]/eventos:', err);
    return NextResponse.json({ error: 'Erro ao consultar eventos do ticket.' }, { status: 500 });
  }
}
