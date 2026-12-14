import type { Moment } from 'moment';

import { SearchInfo } from 'Query/SearchInfo';
import type { Query } from 'Query/Query';
import { errorMessageForException } from 'lib/ExceptionTools';
import { StatusType } from 'Statuses/StatusConfiguration';
import type { Task } from 'Task/Task';

export const defaultHeatmapWeeks = 12;
export const maximumHeatmapWeeks = 53;

export interface HeatmapOptions {
    weeks: number;
    /** The remaining lines of the code block: ordinary Tasks search instructions. */
    querySource: string;
    error?: string;
}

export interface HeatmapDay {
    date: Moment;
    count: number;
    /** 0 for no completions, otherwise 1 to 4, relative to the busiest day shown. */
    level: number;
}

export interface Heatmap {
    weeks: number;
    /** One entry per day, oldest first, starting at the beginning of a week and ending today. */
    days: HeatmapDay[];
    total: number;
}

/** Split the code block text into the `weeks:` option and the search instructions. */
export function parseHeatmapSource(source: string): HeatmapOptions {
    const options: HeatmapOptions = { weeks: defaultHeatmapWeeks, querySource: '' };
    const queryLines: string[] = [];

    for (const line of source.split('\n')) {
        const match = line.trim().match(/^weeks\s*:(.*)$/i);
        if (match === null) {
            queryLines.push(line);
            continue;
        }

        const weeks = Number(match[1].trim());
        if (Number.isInteger(weeks) && weeks >= 1 && weeks <= maximumHeatmapWeeks) {
            options.weeks = weeks;
        } else {
            options.error = `'weeks' must be a whole number from 1 to ${maximumHeatmapWeeks}. Problem line: "${line.trim()}"`;
        }
    }

    options.querySource = queryLines.join('\n').trim();
    return options;
}

/**
 * Apply only the filters of the query. Sorting, grouping and `limit` are ignored,
 * as they would not change, or would wrongly reduce, the counts.
 */
export function filterTasksForHeatmap(query: Query, tasks: Task[]): { tasks: Task[]; error?: string } {
    if (query.error !== undefined) {
        return { tasks: [], error: query.error };
    }

    const searchInfo = new SearchInfo(query.tasksFile, tasks);
    try {
        let matches = tasks;
        for (const filter of query.filters) {
            matches = matches.filter((task) => filter.filterFunction(task, searchInfo));
        }
        return { tasks: matches };
    } catch (e) {
        return { tasks: [], error: errorMessageForException('Search failed', e) };
    }
}

/** Count the completed tasks on each day of the last `weeks` weeks, including the current one. */
export function buildHeatmap(tasks: Task[], weeks: number, today: Moment): Heatmap {
    const lastDay = today.clone().startOf('day');
    const firstDay = lastDay
        .clone()
        .startOf('week')
        .subtract(weeks - 1, 'weeks');

    const counts = new Map<string, number>();
    for (const task of tasks) {
        const doneDate = task.doneDate;
        if (task.status.type !== StatusType.DONE || !doneDate?.isValid()) {
            continue;
        }
        const key = doneDate.format('YYYY-MM-DD');
        counts.set(key, (counts.get(key) ?? 0) + 1);
    }

    const days: HeatmapDay[] = [];
    for (const date = firstDay.clone(); !date.isAfter(lastDay, 'day'); date.add(1, 'day')) {
        days.push({ date: date.clone(), count: counts.get(date.format('YYYY-MM-DD')) ?? 0, level: 0 });
    }

    const busiest = Math.max(0, ...days.map((day) => day.count));
    for (const day of days) {
        day.level = day.count === 0 ? 0 : Math.ceil((day.count / busiest) * 4);
    }

    return { weeks, days, total: days.reduce((sum, day) => sum + day.count, 0) };
}
