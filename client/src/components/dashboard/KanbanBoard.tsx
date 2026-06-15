'use client';

import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core';
import { useState } from 'react';
import { KanbanColumn } from './KanbanColumn';
import { ApplicationCard } from './ApplicationCard';
import { useApplicationStore } from '@/store/applicationStore';
import { useUiStore } from '@/store/uiStore';
import type { Application, ApplicationStage } from '@/types';

const COLUMNS: {
  id: ApplicationStage;
  label: string;
  accent: string;
  headerBg: string;
  bodyBg: string;
  countBg: string;
}[] = [
  {
    id: 'saved',
    label: 'Saved',
    accent: 'bg-ink-tertiary',
    headerBg: 'bg-surface dark:bg-surface/70',
    bodyBg: 'bg-surface/40 dark:bg-surface/30',
    countBg: 'bg-edge text-ink-secondary',
  },
  {
    id: 'applied',
    label: 'Applied',
    accent: 'bg-brand',
    headerBg: 'bg-info-bg/60 dark:bg-info-bg/30',
    bodyBg: 'bg-info-bg/30 dark:bg-info-bg/15',
    countBg: 'bg-brand/15 text-brand',
  },
  {
    id: 'interview',
    label: 'Interview',
    accent: 'bg-amber-500',
    headerBg: 'bg-amber-50 dark:bg-amber-900/20',
    bodyBg: 'bg-amber-50/50 dark:bg-amber-900/10',
    countBg: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  },
  {
    id: 'offered',
    label: 'Offered',
    accent: 'bg-emerald-500',
    headerBg: 'bg-emerald-50 dark:bg-emerald-900/20',
    bodyBg: 'bg-emerald-50/40 dark:bg-emerald-900/10',
    countBg: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  },
  {
    id: 'rejected',
    label: 'Rejected',
    accent: 'bg-red-400',
    headerBg: 'bg-red-50 dark:bg-red-900/20',
    bodyBg: 'bg-red-50/30 dark:bg-red-900/10',
    countBg: 'bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300',
  },
];

export function KanbanBoard() {
  const { applications, moveStage } = useApplicationStore();
  const showToast = useUiStore((s) => s.showToast);
  const [activeApp, setActiveApp] = useState<Application | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  const allApps = Object.values(applications).flat();

  const handleDragStart = (event: DragStartEvent) => {
    const app = allApps.find((a) => a._id === event.active.id);
    if (app) setActiveApp(app);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveApp(null);
    const { active, over } = event;
    if (!over) return;

    const appId = active.id as string;
    const app = allApps.find((a) => a._id === appId);
    if (!app) return;

    let targetStage: ApplicationStage | null = null;
    const STAGE_IDS = new Set<string>(COLUMNS.map((c) => c.id));

    if (STAGE_IDS.has(over.id as string)) {
      targetStage = over.id as ApplicationStage;
    } else {
      const overApp = allApps.find((a) => a._id === over.id);
      if (overApp) targetStage = overApp.stage;
    }

    if (!targetStage || targetStage === app.stage) return;

    try {
      await moveStage(appId, targetStage);
    } catch {
      showToast('Failed to move application', 'error');
    }
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-3" style={{ minWidth: 'max-content' }}>
        {COLUMNS.map((col) => (
          <KanbanColumn
            key={col.id}
            column={col}
            applications={applications[col.id] ?? []}
          />
        ))}
      </div>

      <DragOverlay dropAnimation={null}>
        {activeApp && (
          <div className="rotate-1 scale-[1.03] opacity-95 w-[280px] shadow-[0_20px_60px_rgba(0,0,0,0.25)]">
            <ApplicationCard application={activeApp} isOverlay />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
