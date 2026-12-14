import type { Heatmap } from 'Heatmap/HeatmapData';

function plural(count: number, word: string): string {
    return `${count} ${word}${count === 1 ? '' : 's'}`;
}

/** Draw the heatmap into an element: a column per week, a square per day, and a caption. */
export function drawHeatmap(container: HTMLElement, heatmap: Heatmap): void {
    const root = container.createDiv({ cls: 'tasks-heatmap' });
    const grid = root.createDiv({ cls: 'tasks-heatmap-grid' });

    for (const day of heatmap.days) {
        const cell = grid.createDiv({ cls: 'tasks-heatmap-day' });
        cell.dataset.level = String(day.level);
        // Obsidian shows aria-label as a tooltip.
        cell.setAttribute(
            'aria-label',
            `${plural(day.count, 'task')} completed on ${day.date.format('ddd D MMM YYYY')}`,
        );
    }

    root.createDiv({
        cls: 'tasks-heatmap-caption',
        text: `${plural(heatmap.total, 'task')} completed in the last ${plural(heatmap.weeks, 'week')}`,
    });
}
