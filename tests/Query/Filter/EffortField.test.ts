import { EffortField } from 'Query/Filter/EffortField';
import { TaskBuilder } from '../../TestingTools/TaskBuilder';
import { testFilter } from '../../TestingTools/FilterTestHelpers';
import { expectTaskComparesAfter, expectTaskComparesBefore } from '../../CustomMatchers/CustomMatchersForSorting';

const efforts = ['high', 'medium', 'low', ''];

function matching(filter: string): string[] {
    const filterOrError = new EffortField().createFilterOrErrorMessage(filter);
    const matches: string[] = [];
    for (const effort of efforts) {
        // Use testFilter's own assertion by probing each outcome.
        try {
            testFilter(filterOrError, new TaskBuilder().effort(effort), true);
            matches.push(effort);
        } catch {
            testFilter(filterOrError, new TaskBuilder().effort(effort), false);
        }
    }
    return matches;
}

describe('effort filters', () => {
    it.each([
        ['effort is high', ['high']],
        ['effort high', ['high']],
        ['effort is medium', ['medium']],
        ['effort is low', ['low']],
        ['effort is none', ['']],
        ['effort not high', ['medium', 'low', '']],
        ['effort not none', ['high', 'medium', 'low']],
        ['effort is above medium', ['high']],
        ['effort is above none', ['high', 'medium', 'low']],
        ['effort is below medium', ['low', '']],
        ['effort is below low', ['']],
        ['EFFORT IS HIGH', ['high']],
    ])('%s', (filter, expected) => {
        expect(matching(filter)).toEqual(expected);
    });

    it('explains simple filters', () => {
        const filterOrError = new EffortField().createFilterOrErrorMessage('effort high');
        expect(filterOrError.filter!.explanation.asString()).toEqual('effort is high');
    });

    it('rejects unknown values', () => {
        expect(new EffortField().canCreateFilterForLine('effort is huge')).toEqual(false);
        expect(new EffortField().canCreateFilterForLine('effort is highest')).toEqual(false);
    });

    it('does not use effort field for priority lines', () => {
        expect(new EffortField().canCreateFilterForLine('priority is high')).toEqual(false);
    });
});

describe('effort sorting', () => {
    const sorter = new EffortField().createNormalSorter();

    it('sorts high effort first and no effort last', () => {
        const high = new TaskBuilder().effort('high').build();
        const medium = new TaskBuilder().effort('medium').build();
        const low = new TaskBuilder().effort('low').build();
        const none = new TaskBuilder().build();

        expectTaskComparesBefore(sorter, high, medium);
        expectTaskComparesBefore(sorter, medium, low);
        expectTaskComparesBefore(sorter, low, none);
        expectTaskComparesAfter(sorter, none, high);
    });

    it('supports reverse sorting', () => {
        const high = new TaskBuilder().effort('high').build();
        const low = new TaskBuilder().effort('low').build();
        expectTaskComparesAfter(new EffortField().createReverseSorter(), high, low);
    });

    it('does not support grouping', () => {
        expect(new EffortField().supportsGrouping()).toEqual(false);
    });
});
