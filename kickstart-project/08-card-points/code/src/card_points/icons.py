"""Small line drawings, one path each, on a 24 x 24 grid."""

PATHS = {
    # kinds of benefit
    "lounge": "M5 11V7a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v4M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3zM6 18v2M18 18v2",
    "travel": "M3 13l18-8-6 16-3.5-6.500zM11.500 14.500L21 5",
    "shield": "M12 3l8 3v6c0 4.500-3.200 7.800-8 9-4.800-1.200-8-4.500-8-9V6zM8.500 12l2.500 2.500 4.500-5",
    "phone": "M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z",
    "parking": "M5 4h14v16H5zM10 16V8h3a2.500 2.500 0 0 1 0 5h-3",
    "service": "M4 7h10M18 7h2M4 17h2M10 17h10M14 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M6 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
    "cash": "M3 7h18v10H3zM12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 1 0 0-5M6 10v4M18 10v4",
    "part": "M12 4a8 8 0 1 0 8 8h-8zM15 3.500A7 7 0 0 1 20.500 9H15z",
    "save": "M4 4h8l8 8-8 8-8-8zM8 8h.01",
    "points": "M12 3l2.600 5.600 6.100.7-4.500 4.200 1.200 6L12 16.500 6.600 19.500l1.200-6L3.300 9.300l6.100-.7z",
    "health": "M9 4h6v5h5v6h-5v5H9v-5H4V9h5z",
    "school": "M2 9l10-5 10 5-10 5zM6 11.500V16c3 2.500 9 2.500 12 0v-4.500M22 9v6",
    "food": "M7 3v7a2 2 0 0 1-4 0V3M5 12v9M17 3c-2.500 1-3.500 4-3.500 7H17zM17 3v18",
    "star": "M6 4h12l3 5-9 11L3 9zM3 9h18M9 9l3 11 3-11",
    # places
    "other": "M4 10v10h16V10M3 10l2-6h14l2 6zM10 20v-5h4v5",
    "dining": "M7 3v7a2 2 0 0 1-4 0V3M5 12v9M17 3c-2.500 1-3.500 4-3.500 7H17zM17 3v18",
    "supermarket": "M3 4h3l2.500 11h9L20 7H7M9 19.500a1 1 0 1 0 2 0 1 1 0 1 0-2 0M15 19.500a1 1 0 1 0 2 0 1 1 0 1 0-2 0",
    "fuel": "M5 20V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v15M3 20h12M7 8h4M13 11h2a2 2 0 0 1 2 2v3a1.500 1.500 0 0 0 3 0V9l-3-3",
    "ptt": "M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11zM9.500 14.500a2.500 2.500 0 0 0 2.500 2.500",
    "shopee": "M5 8h14l-1 12H6zM9 8a3 3 0 0 1 6 0",
    "lineman": "M5 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0M16 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0M9 17h7l-2-10h-3M3 14h5l1-4H4z",
    "online": "M4 5h16v11H4zM2 19h20M12 8v5M9.500 10.500L12 13l2.500-2.500",
    "siam": "M4 20V9l8-5 8 5v11M9 20v-6h6v6M8 11h.01M12 9h.01M16 11h.01",
    "mtl": "M12 20S4 15 4 9.500A4 4 0 0 1 12 7a4 4 0 0 1 8 2.500C20 15 12 20 12 20z",
    "japan": "M3 6c6 2 12 2 18 0M5 10h14M7.500 7.500V20M16.500 7.500V20M12 7.500V10",
    "hongkong": "M4 20V10h4v10M10 20V4h4v16M16 20v-8h4v8M2 20h20",
    "abroad": "M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
    # buttons
    "check": "M5 12.500l4.500 4.500L19 7.500",
    "plus": "M12 5v14M5 12h14",
    "out": "M8 5h11v11M19 5L6 18",
    "clock": "M12 4a8 8 0 1 0 0 16 8 8 0 1 0 0-16M12 8v4.500l3 2",
}


def icon(name):
    return (f'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="{PATHS[name]}" fill="none" stroke="currentColor" '
            'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>')
