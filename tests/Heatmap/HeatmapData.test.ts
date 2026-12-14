/**
 * @vitest-environment jsdom
 */
import moment from 'moment';

import { buildHeatmap, filterTasksForHeatmap, parseHeatmapSource } from 'Heatmap/HeatmapData';
import { drawHeatmap } from 'Heatmap/HeatmapView';
import { Query } from 'Query/Query';
import { Status } from 'Statuses/Status';
import { TaskBuilder } from '../TestingTools/TaskBuilder';

window.moment = moment;

// A Wednesday
const today = moment('2026-12-16');

const doneOn = (date: string) => new TaskBuilder().status(Status.DONE).doneDate(date).build();

describe('parseHeatmapSource', () => {
    it('defaults to 12 weeks', () => {
        expect(parseHeatmapSource('')).toEqual({ weeks: 12, querySource: '' });
    });

    it('separates the number of weeks from the search instructions', () => {
        expect(parseHeatmapSource('weeks: 4\neffort is high')).toEqual({ weeks: 4, querySource: 'effort is high' });
    });

    it.each(['0', '54', '2.5', 'lots', ''])('rejects weeks: %s', (value) => {
        expect(parseHeatmapSource(`weeks: ${value}`).error).toContain("'weeks' must be a whole number");
    });
});

describe('buildHeatmap', () => {
    it('covers whole weeks and ends today', () => {
        const { days } = buildHeatmap([], 12, today);

        expect(days[0].date.day()).toEqual(today.clone().startOf('week').day());
        expect(days.length).toEqual(11 * 7 + today.diff(today.clone().startOf('week'), 'days') + 1);
        expect(days[days.length - 1].date.format('YYYY-MM-DD')).toEqual('2026-12-16');
    });

    it('counts done tasks by done date, ignoring other tasks and dates outside the range', () => {
        const tasks = [
            doneOn('2026-12-16'),
            doneOn('2026-12-15'),
            doneOn('2026-12-15'),
            doneOn('2026-12-15'),
            doneOn('2026-12-15'),
            doneOn('2026-01-01'),
            doneOn('2026-12-17'),
            new TaskBuilder().status(Status.TODO).doneDate('2026-12-16').build(),
            new TaskBuilder().status(Status.DONE).build(),
        ];

        const heatmap = buildHeatmap(tasks, 1, today);
        const byDate = Object.fromEntries(heatmap.days.map((day) => [day.date.format('YYYY-MM-DD'), day]));

        expect(heatmap.total).toEqual(5);
        expect(byDate['2026-12-16']).toMatchObject({ count: 1, level: 1 });
        expect(byDate['2026-12-15']).toMatchObject({ count: 4, level: 4 });
        expect(byDate['2026-12-14']).toMatchObject({ count: 0, level: 0 });
    });
});

describe('filterTasksForHeatmap', () => {
    const tasks = [
        new TaskBuilder().description('one apple').build(),
        new TaskBuilder().description('two apple').build(),
        new TaskBuilder().description('pear').build(),
    ];

    it('applies filters, but not limit', () => {
        const result = filterTasksForHeatmap(new Query('description includes apple\nlimit 1'), tasks);

        expect(result.tasks.length).toEqual(2);
        expect(result.error).toBeUndefined();
    });

    it('reports an invalid instruction', () => {
        expect(filterTasksForHeatmap(new Query('nonsense'), tasks).error).toContain('do not understand query');
    });
});

describe('drawHeatmap', () => {
    it('draws a square for each day, and a caption', () => {
        const container = document.createElement('div');
        const heatmap = buildHeatmap([doneOn('2026-12-16')], 2, today);

        drawHeatmap(container, heatmap);

        const cells = container.querySelectorAll<HTMLElement>('.tasks-heatmap-day');
        expect(cells.length).toEqual(heatmap.days.length);
        expect(cells[cells.length - 1].dataset.level).toEqual('4');
        expect(cells[cells.length - 1].getAttribute('aria-label')).toEqual('1 task completed on Wed 16 Dec 2026');
        expect(container.querySelector('.tasks-heatmap-caption')?.textContent).toEqual(
            '1 task completed in the last 2 weeks',
        );
    });
});
