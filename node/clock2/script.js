const pressThing = document.createElement("button")
const timeText = document.createElement("p")
const nextSecondsText = document.createElement("p")
const thing = document.createElement("img")
const stopwatch = document.createElement("p")

pressThing.id = "press-thing"
timeText.id = "timer-text"
nextSecondsText.id = "next-seconds-text"
thing.id = "thing"
stopwatch.id = "stopwatch"

let lastTime = Date.now()
let nextSeconds = Math.ceil(Math.random() * 10)
nextSecondsText.textContent = "Press button in " + nextSeconds + " seconds"

const imgs = ["https://i.pinimg.com/474x/36/c8/f8/36c8f88e338325431860f1fbbab69e8e.jpg", 
              "https://i.pinimg.com/474x/5c/fa/69/5cfa69ec4bf5a141a71ce5f54428ade7.jpg",
              "https://preview.redd.it/my-friend-keeps-sending-these-hamsters-as-reaction-images-v0-itomr76z385f1.jpg?width=1080&crop=smart&auto=webp&s=71915b50b3e6476136e9063dd8587b3fdb2e3346",
              "https://preview.redd.it/my-friend-keeps-sending-these-hamsters-as-reaction-images-v0-p95a726z385f1.jpg?width=1080&crop=smart&auto=webp&s=61bdfb606c24a5bbdba127a2c2b719a3a9889cce",
              "https://i.redd.it/pxf1726z385f1.jpg",
              "https://i.redd.it/9ak8o26z385f1.jpg",
              "https://i.redd.it/1kxqm26z385f1.jpg",
              "https://i.pinimg.com/736x/94/d4/59/94d4590d97a6a882cf33f9e1e4fe513d.jpg",
              "https://i.pinimg.com/1200x/96/a6/7d/96a67dae04627d676d92fe5d656861c7.jpg",
              "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSTSfNxF3YeTRvUoHyg_WYRTuz7qpNu88GwWggKHrbQfv3czGrIJN9MnQDa&s=10",
              "https://i.pinimg.com/236x/1f/cc/d3/1fccd3da62720c0484e9b73d4f3771a3.jpg",
              "https://i.pinimg.com/236x/c0/1b/17/c01b17509588bf202186ccfe4f7afeb4.jpg",
              "https://pub-e6e58aeeeb9c474fb0d35a5f6f05b8ca.r2.dev/uploads/icon/255545_2025_10_18_08_39_56_TIBNwW_300x300_icon.png",
              "https://media.tenor.com/ro4F5ZUVNfsAAAAe/dumb-hamster.png"]

const sfx = ["https://www.myinstants.com/media/sounds/shinese-gong.mp3",
             "https://www.myinstants.com/media/sounds/vine-boom.mp3",
             "https://www.myinstants.com/media/sounds/nuke-bomb.mp3",
             "https://www.myinstants.com/media/sounds/fahh-and-vine-boom.mp3",
             "https://www.myinstants.com/media/sounds/slap-quandale-dingle.mp3",
             "https://www.myinstants.com/media/sounds/the-one-piece-is-real.mp3",
             "https://www.myinstants.com/media/sounds/erm-what-the-sigma_su7GnzC.mp3",
             "https://www.myinstants.com/media/sounds/nokia-8-bit.mp3",
             "https://www.myinstants.com/media/sounds/rick-roll_B9ZrDk1.mp3",
             "https://www.myinstants.com/media/sounds/nom-nom-nom_gPJiWn4.mp3",
]

const stopWatchModeClassNames = ["mode1", "mode2", "mode3", "mode4", "mode5", "mode6"]
let prevStopWatchClassName = null

pressThing.textContent = "Press Me"
pressThing.addEventListener("click", function () {
    const nowTime = Date.now()
    const secondsSinceClick = (nowTime - lastTime) / 1000
    timeText.textContent = secondsSinceClick + " seconds"
    if (Math.abs(secondsSinceClick - nextSeconds) <= 0.5) {
        const audio = new Audio(sfx[Math.floor(Math.random() * sfx.length)])
        audio.volume = 0.5
        audio.play()
        
        thing.classList.remove("bad")
        thing.classList.add("good")
        thing.src = imgs[Math.floor(Math.random() * imgs.length)]
    } else {
        thing.classList.remove("good")
        thing.classList.add("bad")
    }
    const newStopWatchName = stopWatchModeClassNames[Math.floor(Math.random() * stopWatchModeClassNames.length)]
    stopwatch.classList.add(newStopWatchName)
    if (prevStopWatchClassName !== null) {
        stopwatch.classList.remove(prevStopWatchClassName)
    }
    prevStopWatchClassName = newStopWatchName
    lastTime = nowTime
    nextSeconds = Math.ceil(Math.random() * 10)
    nextSecondsText.textContent = "Press button in " + nextSeconds + " seconds"
})

setInterval(function () {
    const nowTime = Date.now()
    const rawSecondsSinceClick = (nowTime - lastTime) / 1000
    const secondsSinceClick = rawSecondsSinceClick % 60
    const minutesSinceClick = Math.floor(rawSecondsSinceClick / 60)
    stopwatch.textContent = minutesSinceClick + " : " + secondsSinceClick
}, 10)

document.body.appendChild(stopwatch)
document.body.appendChild(nextSecondsText)
document.body.appendChild(pressThing)
document.body.appendChild(timeText)
document.body.appendChild(thing)