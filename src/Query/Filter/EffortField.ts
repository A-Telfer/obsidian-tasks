import type { Task } from 'Task/Task';
import { Explanation } from 'Query/Explain/Explanation';
import type { Comparator } from 'Query/Sort/Sorter';
import { Field } from 'Query/Filter/Field';
import { Filter } from 'Query/Filter/Filter';
import { FilterOrErrorMessage } from 'Query/Filter/FilterOrErrorMessage';

/**
 * Sort order of the effort values: high effort first, tasks with no effort last.
 * A lower rank means 'higher' effort, mirroring the way {@link PriorityField} orders priorities.
 */
const effortRanks: { [effort: string]: number } = {
    high: 0,
    medium: 1,
    low: 2,
    none: 3,
};

function effortRank(task: Task): number {
    return effortRanks[task.effort === '' ? 'none' : task.effort] ?? effortRanks.none;
}

export class EffortField extends Field {
    // See PriorityField for an explanation of the nested capture groups.
    private static readonly effortRegexp = /^effort(\s+is)?(\s+(above|below|not))?(\s+(low|none|medium|high))$/i;

    createFilterOrErrorMessage(line: string): FilterOrErrorMessage {
        const effortMatch = Field.getMatch(this.filterRegExp(), line);
        if (effortMatch === null) {
            return FilterOrErrorMessage.fromError(line, 'do not understand query filter (effort)');
        }

        const filterEffortString = effortMatch[5].toLowerCase();
        const filterRank = effortRanks[filterEffortString];

        let explanation = line;
        let filter;
        switch (effortMatch[3]?.toLowerCase()) {
            case 'above':
                filter = (task: Task) => effortRank(task) < filterRank;
                break;
            case 'below':
                filter = (task: Task) => effortRank(task) > filterRank;
                break;
            case 'not':
                filter = (task: Task) => effortRank(task) !== filterRank;
                break;
            default:
                filter = (task: Task) => effortRank(task) === filterRank;
                explanation = `${this.fieldName()} is ${filterEffortString}`;
        }

        return FilterOrErrorMessage.fromFilter(new Filter(line, filter, new Explanation(explanation)));
    }

    public fieldName(): string {
        return 'effort';
    }

    protected filterRegExp(): RegExp {
        return EffortField.effortRegexp;
    }

    public supportsSorting(): boolean {
        return true;
    }

    public comparator(): Comparator {
        return (a: Task, b: Task) => {
            return effortRank(a) - effortRank(b);
        };
    }
}
