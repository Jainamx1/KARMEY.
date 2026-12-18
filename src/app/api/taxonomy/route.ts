import { NextResponse } from 'next/server';
import { getStore } from '@/lib/db/store';

export async function GET() {
  const store = getStore();
  return NextResponse.json({
    localities: store.localities,
    trades: store.trades,
    skills: store.skills,
    creditPacks: store.creditPacks.filter((p) => p.isActive),
  });
}
