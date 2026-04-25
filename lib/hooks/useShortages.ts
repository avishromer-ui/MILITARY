import { useMemo } from 'react';
import { useAssignmentStore } from '../store/useAssignmentStore';
import { useTaskStore } from '../store/useTaskStore';
import { isTaskActiveOnDate, parseISO } from '../utils/dateHe';
import type { ShortageAlert } from '../types';

/** Returns shortage alerts for a given date or date range */
export function useShortages(dates: string[]): ShortageAlert[] {
  const { assignments } = useAssignmentStore();
  const { tasks, taskTypes } = useTaskStore();

  return useMemo(() => {
    const alerts: ShortageAlert[] = [];

    for (const dateStr of dates) {
      const date = parseISO(dateStr);

      for (const task of tasks) {
        if (!isTaskActiveOnDate(task.active_days, date)) continue;

        // Check task is within valid date range
        const validFrom = parseISO(task.valid_from);
        if (date < validFrom) continue;
        if (task.valid_until) {
          const validUntil = parseISO(task.valid_until);
          if (date > validUntil) continue;
        }

        const activeAssignments = assignments.filter(
          (a) => a.task_id === task.id && a.assignment_date === dateStr && a.status === 'ACTIVE'
        );

        const assigned = activeAssignments.length;
        const missing = task.soldiers_required - assigned;

        if (missing > 0) {
          const taskType = taskTypes.find((tt) => tt.id === task.task_type_id);
          if (taskType) {
            alerts.push({
              task,
              taskType,
              date: dateStr,
              required: task.soldiers_required,
              assigned,
              missing,
            });
          }
        }
      }
    }

    // Sort by most missing first
    return alerts.sort((a, b) => b.missing - a.missing);
  }, [dates, assignments, tasks, taskTypes]);
}
