export const SUPABASE_CONFIG = {
    url: 'https://lswxyphmpvxfptxtmafa.supabase.co',
    anonKey: 'sb_publishable_yljumN4VC2sMlX_dyxwdpg_E6XH92fS'
};

export const GAME_CONFIG = {
    width: 480,
    height: 800,
    tileSize: 40,
    headerHeight: 40,
    initialCoins: 150,
    towerCosts: {
        basic: 50,
        slow: 70,
        laser: 105,
        fire: 120
    },
    towerRanges: {
        basic: 95,
        slow: 100,
        laser: 90,
        fire: 100
    },
    towerPreviewColors: {
        basic: 'rgba(255, 204, 0, 0.25)',
        slow: 'rgba(144, 202, 249, 0.25)',
        laser: 'rgba(0, 255, 255, 0.25)',
        fire: 'rgba(255, 87, 34, 0.25)'
    },
    towerSelectionColors: {
        basic: 'rgba(255, 204, 0, 0.2)',
        slow: 'rgba(144, 202, 249, 0.2)',
        laser: 'rgba(0, 255, 255, 0.2)',
        fire: 'rgba(255, 87, 34, 0.2)'
    }
};

export const MAP_LAYOUTS = [
    [{x: 1, y: 0}, {x: 1, y: 4}, {x: 9, y: 4}, {x: 9, y: 10}, {x: 2, y: 10}, {x: 2, y: 16}, {x: 9, y: 16}, {x: 9, y: 18}],
    [{x: 5, y: 0}, {x: 5, y: 3}, {x: 10, y: 3}, {x: 10, y: 8}, {x: 1, y: 8}, {x: 1, y: 14}, {x: 8, y: 14}, {x: 8, y: 18}],
    [{x: 2, y: 0}, {x: 2, y: 6}, {x: 9, y: 6}, {x: 9, y: 10}, {x: 2, y: 10}, {x: 2, y: 15}, {x: 9, y: 15}, {x: 9, y: 18}],
    [{x: 6, y: 0}, {x: 6, y: 2}, {x: 2, y: 2}, {x: 2, y: 11}, {x: 10, y: 11}, {x: 10, y: 15}, {x: 6, y: 15}, {x: 6, y: 18}],
    [{x: 1, y: 0}, {x: 1, y: 5}, {x: 10, y: 5}, {x: 10, y: 10}, {x: 1, y: 10}, {x: 1, y: 14}, {x: 10, y: 14}, {x: 10, y: 18}],
    [{x: 1, y: 0}, {x: 1, y: 4}, {x: 4, y: 4}, {x: 4, y: 9}, {x: 7, y: 9}, {x: 7, y: 13}, {x: 10, y: 13}, {x: 10, y: 18}],
    [{x: 8, y: 0}, {x: 8, y: 5}, {x: 2, y: 5}, {x: 2, y: 10}, {x: 10, y: 10}, {x: 10, y: 14}, {x: 4, y: 14}, {x: 4, y: 18}],
    [{x: 3, y: 0}, {x: 3, y: 8}, {x: 8, y: 8}, {x: 8, y: 3}, {x: 10, y: 3}, {x: 10, y: 18}],
    [{x: 9, y: 0}, {x: 9, y: 6}, {x: 2, y: 6}, {x: 2, y: 12}, {x: 10, y: 12}, {x: 10, y: 18}],
    [{x: 4, y: 0}, {x: 4, y: 3}, {x: 1, y: 3}, {x: 1, y: 9}, {x: 10, y: 9}, {x: 10, y: 13}, {x: 2, y: 13}, {x: 2, y: 16}, {x: 7, y: 16}, {x: 7, y: 18}]
];