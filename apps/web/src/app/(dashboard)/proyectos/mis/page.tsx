'use client';

import { useRouter } from 'next/navigation';
import { FolderKanban, Calendar, Users, AlertTriangle, Clock, TrendingUp, Pause, CheckCircle2, XCircle } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { ModuleGate } from '@/components/module-gate';
import { useMyProjects } from '@/modules/projects/hooks/use-projects';
import type { Project } from '@xenith/shared-types';

const STATUS_CONFIG = {
  PLANNING:    { label: 'Planificación', bg: 'bg-indigo-500/20', text: 'text-indigo-300', icon: Clock },
  IN_PROGRESS: { label: 'En progreso',  bg: 'bg-emerald-500/20', text: 'text-emerald-300', icon: TrendingUp },
  ON_HOLD:     { label: 'En pausa',     bg: 'bg-amber-500/20',   text: 'text-amber-300',  icon: Pause },
  COMPLETED:   { label: 'Completado',   bg: 'bg-green-500/20',   text: 'text-green-300',  icon: CheckCircle2 },
  CANCELLED:   { label: 'Cancelado',    bg: 'bg-red-500/20',     text: 'text-red-300',    icon: XCircle },
};

const PRIORITY_CONFIG = {
  LOW:      { label: 'Baja',    dot: 'bg-slate-400' },
  MEDIUM:   { label: 'Media',   dot: 'bg-blue-400' },
  HIGH:     { label: 'Alta',    dot: 'bg-amber-400' },
  CRITICAL: { label: 'Crítica', dot: 'bg-red-400' },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status as keyof typeof STATUS_CONFIG];
  if (!cfg) return null;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${cfg.bg} ${cfg.text}`}>
      <Icon size={11} />{cfg.label}
    </span>
  );
}

function ProjectRow({ project }: { project: Project }) {
  const router = useRouter();
  const now = new Date();
  const isOverdue = project.dueDate && new Date(project.dueDate) < now &&
    project.status !== 'COMPLETED' && project.status !== 'CANCELLED';
  const prio = PRIORITY_CONFIG[project.priority as keyof typeof PRIORITY_CONFIG];

  return (
    <div
      onClick={() => router.push(`/proyectos/${project.id}`)}
      className="flex cursor-pointer items-center gap-4 rounded-xl border border-white/10 bg-white/5 px-5 py-4 hover:bg-white/8 transition-all"
    >
      <div className="h-3 w-3 rounded-full flex-shrink-0" style={{ background: project.color ?? '#6366f1' }} />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-white truncate">{project.title}</p>
        {project.description && <p className="text-xs text-slate-500 truncate mt-0.5">{project.description}</p>}
      </div>
      <StatusBadge status={project.status} />
      <div className="hidden sm:flex items-center gap-1.5">
        <span className={`h-2 w-2 rounded-full ${prio?.dot}`} />
        <span className="text-xs text-slate-500">{prio?.label}</span>
      </div>
      <div className="hidden md:flex items-center gap-1.5 text-xs">
        <Users size={12} className="text-slate-500" />
        <span className="text-slate-400">{project._count.members}</span>
      </div>
      {project.dueDate && (
        <div className={`hidden lg:flex items-center gap-1.5 text-xs ${isOverdue ? 'text-red-400' : 'text-slate-500'}`}>
          {isOverdue && <AlertTriangle size={11} />}
          <Calendar size={11} />
          <span>{format(new Date(project.dueDate), 'd MMM yyyy', { locale: es })}</span>
        </div>
      )}
    </div>
  );
}

export default function MisProyectosPage() {
  const { data: projects = [], isLoading } = useMyProjects();

  const managing = projects.filter((p) => p.status !== 'COMPLETED' && p.status !== 'CANCELLED');
  const completed = projects.filter((p) => p.status === 'COMPLETED' || p.status === 'CANCELLED');

  return (
    <ModuleGate moduleSlug="proyectos">
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <FolderKanban size={24} className="text-indigo-400" />
          <div>
            <h1 className="text-2xl font-bold text-white">Mis proyectos</h1>
            <p className="text-sm text-slate-400">Proyectos donde eres jefe o miembro del equipo</p>
          </div>
        </div>

        {isLoading ? (
          <div className="text-slate-400">Cargando...</div>
        ) : projects.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 py-16 text-center">
            <FolderKanban size={40} className="mx-auto mb-3 text-slate-600" />
            <p className="text-slate-400">No estás asignado a ningún proyecto</p>
          </div>
        ) : (
          <>
            {managing.length > 0 && (
              <div className="space-y-3">
                <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wide">Activos ({managing.length})</h2>
                {managing.map((p) => <ProjectRow key={p.id} project={p} />)}
              </div>
            )}
            {completed.length > 0 && (
              <div className="space-y-3">
                <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wide">Finalizados ({completed.length})</h2>
                {completed.map((p) => <ProjectRow key={p.id} project={p} />)}
              </div>
            )}
          </>
        )}
      </div>
    </ModuleGate>
  );
}
