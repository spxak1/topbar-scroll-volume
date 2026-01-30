import Adw from 'gi://Adw';
import Gtk from 'gi://Gtk';
import Gio from 'gi://Gio';
import { ExtensionPreferences } from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

export default class TopBarScrollPrefs extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const page = new Adw.PreferencesPage();
        const group = new Adw.PreferencesGroup({ title: 'Behavior' });
        page.add(group);

        const row = new Adw.ActionRow({ title: 'Invert Scroll Direction' });
        const toggle = new Gtk.Switch({
            valign: Gtk.Align.CENTER,
        });

        const settings = this.getSettings();
        
        settings.bind(
            'invert-scroll',
            toggle,
            'active',
            Gio.SettingsBindFlags.DEFAULT
        );

        row.add_suffix(toggle);
        row.set_activatable_widget(toggle);

        group.add(row);
        window.add(page);
    }
}
