const toggleBtn = document.getElementById('theme-toggle');
const body = document.body;
const themes = ['light', 'dark', 'auto', 'psx-light', 'psx-dark'];

// --- Cat GIF Setup ---
const gifs = document.querySelectorAll(".nav-gif img");
const basePath = window.location.pathname.includes("/notes/") ? "../images/" : "images/";
const assets = {
    anim: basePath + "cat-roll.gif",
    still: basePath + "cat-roll-frame20.png"
};
let isGifPaused = sessionStorage.getItem("gifPaused") === "true";

// Initialize Theme State
let savedTheme = localStorage.getItem('theme') || 'auto';
let currentIndex = themes.indexOf(savedTheme);
// Fallback if localStorage had an invalid value
if (currentIndex === -1) currentIndex = 2; 

// --- Core Update Functions ---

function updateGifDisplay() {
    gifs.forEach(gif => {
        gif.src = isGifPaused ? assets.still : assets.anim;
    });
}

function updateTheme(theme) {
    // 1. Remove all mode classes
    body.classList.remove('light-mode', 'dark-mode', 'psx-light', 'psx-dark');

    // 2. Apply classes and button text
    if (theme === 'auto') {
        toggleBtn.textContent = '🔄'; 
        localStorage.removeItem('theme');
    } else {
        body.classList.add(theme + (theme.startsWith('psx') ? '' : '-mode'));
        localStorage.setItem('theme', theme);
        
        // Update button emojis
        if (theme === 'light') toggleBtn.textContent = '🌞';
        else if (theme === 'dark') toggleBtn.textContent = '🌙';
        else if (theme === 'psx-light') toggleBtn.textContent = '🎮';
        else if (theme === 'psx-dark') toggleBtn.textContent = '👾';
    }
}

// --- Initialization & Event Listeners ---

// Set initial state on load
updateGifDisplay();
updateTheme(themes[currentIndex]);

// Cycle through themes on click
toggleBtn.addEventListener('click', () => {
    currentIndex = (currentIndex + 1) % themes.length;
    updateTheme(themes[currentIndex]);
});

// Handle GIF pause/play clicks
gifs.forEach(gif => {
    gif.addEventListener("click", () => {
        isGifPaused = !isGifPaused;
        sessionStorage.setItem("gifPaused", isGifPaused.toString());
        updateGifDisplay();
    });
});
