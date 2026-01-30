import Clutter from 'gi://Clutter';
import Gvc from 'gi://Gvc';
import Gio from 'gi://Gio';
import { Extension } from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

export default class TopBarScrollVolume extends Extension {
    enable() {
        this._settings = this.getSettings();
        
        // Accumulator for smooth scrolling devices (touchpads)
        this._scrollAccumulator = 0; 

        this._mixerControl = new Gvc.MixerControl({ name: 'TopBar Scroll Volume' });
        this._mixerControl.open();
        
        this._scrollId = Main.panel.connect('scroll-event', (actor, event) => {
            return this._handleScroll(event);
        });
    }

    disable() {
        if (this._scrollId) {
            Main.panel.disconnect(this._scrollId);
            this._scrollId = null;
        }
        
        if (this._mixerControl) {
            this._mixerControl.close();
            this._mixerControl = null;
        }
        
        this._settings = null;
    }

    _handleScroll(event) {
        const stream = this._mixerControl.get_default_sink();
        if (!stream) return Clutter.EVENT_PROPAGATE;

        const invert = this._settings.get_boolean('invert-scroll');
        const direction = event.get_scroll_direction();
        
        let scrollUp = false;
        let shouldUpdate = false;

        // --- Universal Detection Logic ---
        if (direction === Clutter.ScrollDirection.UP) {
            scrollUp = true;
            shouldUpdate = true;
            this._scrollAccumulator = 0;
        } 
        else if (direction === Clutter.ScrollDirection.DOWN) {
            scrollUp = false;
            shouldUpdate = true;
            this._scrollAccumulator = 0;
        } 
        else if (direction === Clutter.ScrollDirection.SMOOTH) {
            const [_dx, dy] = event.get_scroll_delta();
            this._scrollAccumulator += dy;

            // Threshold: 0.5 is a good balance for touchpads
            const threshold = 0.5; 

            if (this._scrollAccumulator <= -threshold) {
                scrollUp = true;
                shouldUpdate = true;
                this._scrollAccumulator = 0;
            } 
            else if (this._scrollAccumulator >= threshold) {
                scrollUp = false;
                shouldUpdate = true;
                this._scrollAccumulator = 0;
            }
        } 
        else {
            return Clutter.EVENT_PROPAGATE;
        }

        if (!shouldUpdate) return Clutter.EVENT_STOP;

        // --- Volume Logic ---
        const increase = invert ? !scrollUp : scrollUp;
        let currentVolume = stream.volume;
        const maxVolume = this._mixerControl.get_vol_max_norm();
        const step = Math.round(maxVolume / 20); // 5% steps

        let newVolume = currentVolume;

        if (increase) {
            if (stream.is_muted) stream.change_is_muted(false);
            newVolume = Math.min(maxVolume, currentVolume + step);
        } else {
            newVolume = Math.max(0, currentVolume - step);
        }

        if (newVolume !== currentVolume) {
            newVolume = Math.round(newVolume);
            stream.volume = newVolume;
            stream.push_volume();
            
            try {
                Main.osdWindowManager.show(
                    -1, 
                    Gio.ThemedIcon.new('audio-volume-high-symbolic'), 
                    null, 
                    newVolume, 
                    maxVolume
                );
            } catch (e) {
                console.error('[TopBar Scroll] OSD Error:', e);
            }
        }

        return Clutter.EVENT_STOP;
    }
}
