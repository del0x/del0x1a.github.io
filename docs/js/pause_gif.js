function pauseGif() {
    // Grab ALL images inside the .nav-gif span (solves duplicate mobile/desktop navs)
    const gifs = document.querySelectorAll(".nav-gif img");
    if (gifs.length === 0) return;

    const basePath = window.location.pathname.includes("/notes/") ? "../images/" : "images/";

    const assets = {
        anim: basePath + "cat-roll.gif",
        still: basePath + "cat-roll-frame20.png"
    };

    let isPaused = sessionStorage.getItem("gifPaused") === "true";

    const updateGifSrc = () => {
        gifs.forEach(gif => {
            gif.src = isPaused ? assets.still : assets.anim;
        });
    };

    updateGifSrc();

    // Attach the click listener to all found GIFs
    gifs.forEach(gif => {
        gif.addEventListener("click", () => {
            isPaused = !isPaused;
            sessionStorage.setItem("gifPaused", isPaused.toString());
            updateGifSrc();
        });
    });
}

pauseGif();
