import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

export async function GET(req: NextRequest) {
  try {
    const token = req.headers.get('x-session');
    const { searchParams } = new URL(req.url);
    const parentId = searchParams.get('parent_id');

    const client = getSupabaseClient();

    if (!parentId) {
      return NextResponse.json({ tree: [] });
    }

    // Get all agents and build tree in memory
    const { data: allAgents, error } = await client
      .from('profiles')
      .select('id, name, email, parent_id, level_id, total_sales, total_orders, team_count, created_at, agent_levels(name)')
      .eq('role', 'agent');
    if (error) throw new Error(error.message);

    // Build tree structure
    const agentMap = new Map<string, Record<string, unknown>>();
    const roots: Record<string, unknown>[] = [];

    for (const agent of (allAgents || [])) {
      agentMap.set(agent.id, { ...agent, children: [] });
    }

    for (const agent of (allAgents || [])) {
      const node = agentMap.get(agent.id);
      if (agent.parent_id && agentMap.has(agent.parent_id)) {
        const parent = agentMap.get(agent.parent_id);
        if (parent) {
          (parent.children as Record<string, unknown>[]).push(node!);
        }
      } else if (agent.id === parentId || !agent.parent_id) {
        roots.push(node!);
      }
    }

    // If parentId specified, find that specific tree
    if (parentId && agentMap.has(parentId)) {
      return NextResponse.json({ tree: [agentMap.get(parentId)] });
    }

    return NextResponse.json({ tree: roots });
  } catch (error) {
    console.error('Get team tree error:', error);
    return NextResponse.json({ error: 'Failed to get team tree' }, { status: 500 });
  }
}
