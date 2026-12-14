import { MarkdownRenderChild } from 'obsidian';

import { GlobalQuery } from 'Config/GlobalQuery';
import { buildHeatmap, filterTasksForHeatmap, parseHeatmapSource } from 'Heatmap/HeatmapData';
import { drawHeatmap } from 'Heatmap/HeatmapView';
import { State } from 'Obsidian/Cache';
import type { TasksEvents } from 'Obsidian/TasksEvents';
import { getTasksFile } from 'Obsidian/getTasksFile';
import { getQueryForQueryRenderer } from 'Query/QueryRendererHelper';
import type { Task } from 'Task/Task';
import type TasksPlugin from 'main';

/**
 * Draws a grid of task completions for code blocks annotated with 'tasks-heatmap'.
 */
export class HeatmapRenderer {
    constructor({ plugin, events }: { plugin: TasksPlugin; events: TasksEvents }) {
        plugin.registerMarkdownCodeBlockProcessor('tasks-heatmap', (source, el, ctx) => {
            plugin.app.workspace.onLayoutReady(() => {
                ctx.addChild(new HeatmapRenderChild(el, plugin, events, source, ctx.sourcePath));
            });
        });
    }
}

class HeatmapRenderChild extends MarkdownRenderChild {
    private midnightTimeout: number | undefined;

    constructor(
        container: HTMLElement,
        private readonly plugin: TasksPlugin,
        private readonly events: TasksEvents,
        private readonly source: string,
        private readonly filePath: string,
    ) {
        super(container);
    }

    onload() {
        const redrawFromCache = () => this.render(this.plugin.getTasks(), this.plugin.getState());
        const cacheUpdate = this.events.onCacheUpdate(({ tasks, state }) => this.render(tasks, state));
        const settingsChange = this.events.onReloadOpenSearchResults(redrawFromCache);
        this.register(() => {
            this.events.off(cacheUpdate);
            this.events.off(settingsChange);
            window.clearTimeout(this.midnightTimeout);
        });

        redrawFromCache();
        this.redrawAtMidnight();
    }

    private redrawAtMidnight() {
        const now = window.moment();
        const nextMidnight = now.clone().add(1, 'day').startOf('day');
        // Wait an extra second, to be sure the date has changed.
        this.midnightTimeout = window.setTimeout(
            () => {
                this.render(this.plugin.getTasks(), this.plugin.getState());
                this.redrawAtMidnight();
            },
            nextMidnight.diff(now) + 1000,
        );
    }

    private render(allTasks: Task[], state: State) {
        this.containerEl.empty();
        if (state !== State.Warm) {
            this.containerEl.setText('Loading Tasks ...');
            return;
        }

        const options = parseHeatmapSource(this.source);
        const query = getQueryForQueryRenderer(
            options.querySource,
            GlobalQuery.getInstance(),
            getTasksFile(this.plugin.app, this.filePath),
        );
        const { tasks, error } = filterTasksForHeatmap(query, allTasks);

        const message = options.error ?? error;
        if (message !== undefined) {
            this.containerEl.createEl('pre', { text: `Tasks heatmap: ${message}` });
            return;
        }

        drawHeatmap(this.containerEl, buildHeatmap(tasks, options.weeks, window.moment()));
    }
}
