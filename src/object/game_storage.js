export class GameStorage {
    constructor(plugin, legacyCookies) {
        if (!plugin || typeof plugin.add !== 'function') {
            throw new Error('The Rex local storage data plugin is not available.');
        }

        this.data = plugin.add({ name: 'SuperTuxWeb-GameStorage' });
        this.legacyCookies = legacyCookies;
    }

    save(slot, data) {
        this.data.set(slot, JSON.parse(JSON.stringify(data)));
    }

    load(slot) {
        let data = this.data.get(slot);
        if (data === undefined) {
            const legacySave = this.legacyCookies.getCookie(slot);
            if (legacySave === null || legacySave === '') {
                return null;
            }

            data = JSON.parse(legacySave);
            this.save(slot, data);
        }

        return JSON.parse(JSON.stringify(data));
    }
}
