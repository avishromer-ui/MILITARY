import { useMemo } from 'react';
import { useAssignmentStore } from '../store/useAssignmentStore';
import { useTaskStore } from '../store/useTaskStore';
import type { User } from '../types';

/**
 * Returns soldiers eligible for assignment to a given task on a given date.
 * Excludes:
 *   1. Already ACTIVE assignments for this task on this date
 *   2. Soldiers marked unavailable on this date
 *   3. Soldiers NOT in the competency matrix as qualified for this task type
 */
export function useAvailableSoldiers(taskId: string, date: string): User[] {
  const { soldiers, assignments, availability, competencyMatrix } = useAssignmentStore();
  const { tasks } = useTaskStore();

  return useMemo(() => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return [];

    const taskTypeId = task.task_type_id;

    const assignedSoldierIds = new Set(
      assignments
        .filter((a) => a.task_id === taskId && a.assignment_date === date && a.status === 'ACTIVE')
        .map((a) => a.soldier_id)
    );

    const unavailableSoldierIds = new Set(
      availability
        .filter((av) => av.unavailable_date === date)
        .map((av) => av.soldier_id)
    );

    const qualifiedSoldierIds = new Set(
      competencyMatrix
        .filter((cm) => cm.task_type_id === taskTypeId && cm.is_qualified)
        .map((cm) => cm.soldier_id)
    );

    return soldiers.filter((s) => {
      if (assignedSoldierIds.has(s.id)) return false;
      if (unavailableSoldierIds.has(s.id)) return false;
      if (!qualifiedSoldierIds.has(s.id)) return false;
      return true;
    });
  }, [taskId, date, soldiers, assignments, availability, competencyMatrix, tasks]);
}
