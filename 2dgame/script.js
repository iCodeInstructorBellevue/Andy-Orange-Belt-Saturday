// ONLY FOR MILES BELOW
let hasPlayedAudio = false

const player = document.getElementById("player")
let playerX = 0
let playerY = 0

// fix snapping to corner by making the player start in the corner
player.style.left = playerX + "px"
player.style.top = playerY + "px"

document.addEventListener("keydown", function (event) {
    // ONLY FOR MILES BELOW
    if (!hasPlayedAudio) {
        hasPlayedAudio = true;
        // put audio playing here
    }

    if (event.key === "w") {
        playerY -= 10
    } else if (event.key === "s") {
        playerY += 10
    } else if (event.key === "a") {
        playerX -= 10
    } else if (event.key === "d") {
        playerX += 10
    }
    player.style.left = playerX + "px"
    player.style.top = playerY + "px"
})

// ONLY FOR MILES BELOW
document.addEventListener("click", function (event) {
    // put audio playing here
})