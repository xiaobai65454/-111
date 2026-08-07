'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, ChevronDown, ChevronRight } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';

interface TreeNode {
  id: string;
  name: string;
  email: string;
  parent_id: string | null;
  total_orders: number;
  total_sales: string;
  team_count: number;
  created_at: string;
  agent_levels: { name: string } | null;
  children: TreeNode[];
}

export default function TeamPage() {
  const { profile } = useAuth();
  const [tree, setTree] = useState<TreeNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const fetchTree = async () => {
    try {
      const res = await fetch(`/api/team-tree?parent_id=${profile?.id}`);
      if (res.ok) {
        const data = await res.json();
        setTree(data.tree || []);
      }
    } catch (err) {
      console.error('Failed to fetch team tree:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (profile?.id) {
      fetchTree();
    }
  }, [profile?.id]);

  const toggleExpand = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const renderNode = (node: TreeNode, depth: number = 0) => {
    const hasChildren = node.children && node.children.length > 0;
    const isExpanded = expanded.has(node.id);

    return (
      <div key={node.id} style={{ marginLeft: depth * 24 }}>
        <div className="flex items-center gap-2 p-3 bg-white rounded-lg border border-slate-200 hover:border-blue-200 transition-colors">
          {hasChildren ? (
            <button onClick={() => toggleExpand(node.id)} className="text-slate-400 hover:text-slate-600">
              {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </button>
          ) : (
            <span className="w-4" />
          )}
          <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-sm font-medium text-blue-600">
            {node.name.charAt(0)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-sm font-medium truncate">{node.name}</p>
              {node.agent_levels && (
                <span className="text-xs px-1.5 py-0.5 rounded bg-blue-50 text-blue-600">
                  {node.agent_levels.name}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 truncate">{node.email}</p>
          </div>
          <div className="text-right text-xs text-slate-500">
            <p>{node.total_orders} 单</p>
            <p>¥{parseFloat(node.total_sales || '0').toFixed(0)}</p>
          </div>
        </div>
        {hasChildren && isExpanded && (
          <div className="mt-2 space-y-2 border-l-2 border-slate-200 ml-5 pl-3">
            {node.children.map((child) => renderNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">我的团队</h1>
        <p className="text-slate-500 mt-1">查看团队成员和层级关系</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-blue-600" />
            <CardTitle>团队结构</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
            </div>
          ) : tree.length === 0 ? (
            <div className="text-center py-8">
              <Users className="h-12 w-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500">暂无团队成员</p>
              <p className="text-sm text-slate-400 mt-1">分享您的邀请码给好友，邀请他们加入您的团队</p>
              <div className="mt-4 p-3 bg-slate-50 rounded-lg inline-block">
                <p className="text-xs text-slate-500">我的邀请码</p>
                <p className="text-lg font-mono font-bold text-blue-600">{profile?.invite_code || '-'}</p>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {tree.map((node) => renderNode(node))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
