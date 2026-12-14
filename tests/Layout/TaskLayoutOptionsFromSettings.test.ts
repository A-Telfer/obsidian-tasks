import { resetSettings, updateSettings } from 'Config/Settings';
import { TaskLayoutComponent } from 'Layout/TaskLayoutOptions';
import { newTaskLayoutOptionsForRendering } from 'Layout/TaskLayoutOptionsFromSettings';
import { Query } from 'Query/Query';

describe('hide cognitive effort setting', () => {
    afterEach(() => {
        resetSettings();
    });

    it('shows effort by default', () => {
        expect(newTaskLayoutOptionsForRendering().isShown(TaskLayoutComponent.Effort)).toEqual(true);
        expect(new Query('').taskLayoutOptions.isShown(TaskLayoutComponent.Effort)).toEqual(true);
    });

    it('hides effort when the setting is on', () => {
        updateSettings({ hideEffort: true });

        expect(newTaskLayoutOptionsForRendering().isShown(TaskLayoutComponent.Effort)).toEqual(false);
        expect(new Query('').taskLayoutOptions.isShown(TaskLayoutComponent.Effort)).toEqual(false);
    });

    it('does not hide any other component', () => {
        updateSettings({ hideEffort: true });

        const options = newTaskLayoutOptionsForRendering();
        expect(options.hiddenComponents).toEqual([TaskLayoutComponent.Effort]);
    });

    it('lets a search show effort again, even when the setting is on', () => {
        updateSettings({ hideEffort: true });

        const query = new Query('show effort');

        expect(query.error).toBeUndefined();
        expect(query.taskLayoutOptions.isShown(TaskLayoutComponent.Effort)).toEqual(true);
    });

    it('lets a search hide effort, when the setting is off', () => {
        const query = new Query('hide effort');

        expect(query.taskLayoutOptions.isShown(TaskLayoutComponent.Effort)).toEqual(false);
    });
});
