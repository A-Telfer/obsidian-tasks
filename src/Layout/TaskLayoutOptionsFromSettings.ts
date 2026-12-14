import { getSettings } from 'Config/Settings';
import { TaskLayoutComponent, TaskLayoutOptions } from 'Layout/TaskLayoutOptions';

/**
 * Create the {@link TaskLayoutOptions} that a search, or an in-line task, starts with before any
 * `hide` or `show` instructions are applied, honouring the user's settings.
 *
 * Only use this for rendering: it must not be used when writing tasks back to text,
 * as hidden components would be dropped.
 */
export function newTaskLayoutOptionsForRendering(): TaskLayoutOptions {
    const taskLayoutOptions = new TaskLayoutOptions();
    if (getSettings().hideEffort) {
        taskLayoutOptions.setVisibility(TaskLayoutComponent.Effort, false);
    }
    return taskLayoutOptions;
}
