
let selectedMode = "live_rapid";
let data;

function getData(link){
    return new Promise(function (resolve, reject) {
        const request = new XMLHttpRequest();
        request.open("GET", link);
        request.send();
        
        request.onload = () => {
        const API_URL = 'http://localhost:3000';

let selectedMode = "local"; // "local" for your database, or "chess_com" for Chess.com API
let data;

function getData(link){
    return new Promise(function (resolve, reject) {
        const request = new XMLHttpRequest();
        request.open("GET", link);
        request.send();
        
        request.onload = () => {
            if(request.status == 200){
                let data = JSON.parse(request.response);
                resolve(data);
            }else{
                console.log("error fetching data");
                reject("Error fetching data");
            }
        }
    });
}

// Fetch local leaderboard from your database
async function getLocalLeaderboard() {
    try {
        const response = await fetch(`${API_URL}/leaderboard`);
        if (response.ok) {
            const data = await response.json();
            return data.leaderboard;
        } else {
            console.error("Failed to fetch local leaderboard");
            return [];
        }
    } catch (error) {
        console.error("Error fetching local leaderboard:", error);
        return [];
    }
}

// Fetch current user stats
async function getCurrentUserStats() {
    const authToken = sessionStorage.getItem('authToken');
    if (!authToken) return null;

    try {
        const response = await fetch(`${API_URL}/profile`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        if (response.ok) {
            const data = await response.json();
            return data.user;
        }
    } catch (error) {
        console.error("Error fetching user stats:", error);
    }
    return null;
}

async function main(){
    if (selectedMode === "local") {
        await showLocalLeaderboard();
    } else {
        data = await getData("https://api.chess.com/pub/leaderboards");
        setList();
    }
}

main();

async function showLocalLeaderboard() {
    let players = await getLocalLeaderboard();
    let currentUser = await getCurrentUserStats();
    
    let list = document.getElementsByClassName("playerList")[0];
    list.innerHTML = "";

    if (players.length === 0) {
        list.innerHTML = "<div style='text-align: center; padding: 2vh; color: #666;'>No players yet. Start playing to appear on the leaderboard!</div>";
        // Hide loading screen
        let element = document.getElementsByClassName('LoadingScreen')[0];
        if (element) element.classList.toggle("fadeOut", true);
        return;
    }

    for(let i = 0; i < players.length; i++){
        let rank = i + 1;
        let playerItemRank = "<div class='playerItemRank'>" + "# " + rank + "</div>";
        
        // Use default avatar for local players
        let avatarUrl = "https://cdn-icons-png.flaticon.com/512/3177/3177440.png";
        let playerAvatar = "<div class='playerAvatar'>" + "<img src='" + avatarUrl + "' height='100%'>" + "</div>";
        
        // No title for local players
        let playerTitle = "<div class='playerTitleBlank'>N</div>";
        
        let userName = "<div class='userName'>" + players[i].username + "</div>";
        
        // Show games/wins/losses
        let statsText = "<div class='Rating'> W:" + players[i].wins + " L:" + players[i].losses + " </div>";
        let winRate = "<div class='userName' style='color: rgb(52, 52, 52); position: absolute;left: 80%; margin-top: 2vh;'>" + 
                      (players[i].win_rate || 0) + "%" + "</div>";
        
        // Highlight current user
        let highlightStyle = "";
        if (currentUser && currentUser.username === players[i].username) {
            highlightStyle = "style='background-color: rgba(52, 152, 219, 0.1); border-left: 4px solid #3498db;'";
        }

        let playerItem = "<div class='playerItem' " + highlightStyle + ">" + 
                        playerItemRank + playerAvatar + playerTitle + userName + 
                        statsText + winRate + "</div>" + "<hr class='lineSeparate'>";
        list.innerHTML += playerItem;
    }

    // Finish loading
    let element = document.getElementsByClassName('LoadingScreen')[0];
    if (element) element.classList.toggle("fadeOut", true);
}

async function setList(){
    let players = data[selectedMode];
    
    let list = document.getElementsByClassName("playerList")[0];
    list.innerHTML = "";

    for(let i = 0; i < players.length; i++){
        let playerItemRank = "<div class='playerItemRank'>" + "# " + players[i].rank + "</div>";
        let playerAvatar = "<div class='playerAvatar'>" + "<img src='" + players[i].avatar + "' height='100%'>" + "</div>";
        let playerTitle = "<div class='playerTitle'>" + players[i].title + "</div>";
        let userName = "<div class='userName'>" + players[i].username + "</div>";
        let ratingText = "<div class='Rating'> Rating: </div>";
        let rating = "<div class='userName' style='color: rgb(52, 52, 52); position: absolute;left: 80%; margin-top: 2vh;'>" + players[i].score + "</div>";

        let c = await getData(players[i].country);
        let country = "<div class='Country'>" + c.name + "</div>"

        if(players[i].title == undefined){
            playerTitle = "<div class='playerTitleBlank'>N</div>";        
        }

        let playerItem = "<div class='playerItem' id="+ players[i].url +">" + playerItemRank + playerAvatar + playerTitle + userName + ratingText + rating + country + "</div>" + "<hr class='lineSeparate'>";
        list.innerHTML += playerItem;
    }

    // Finish loading
    let element = document.getElementsByClassName('LoadingScreen')[0];
    if (element) element.classList.toggle("fadeOut", true);

    let allPlayers = document.getElementsByClassName("playerItem");
    for(let i = 0; i < allPlayers.length; i++){
        allPlayers[i].addEventListener("click", function(e){
            window.open(allPlayers[i].id)
        })
    }
}

async function changeMode(text){
    let element = document.getElementsByClassName("selectedOption")[0];
    element.innerHTML = text + "<img src='Images/Icons/Dropdown.png' width='15px' style='padding-left: 5px'>";
    
    // Show loading screen
    let loadingScreen = document.getElementsByClassName('LoadingScreen')[0];
    if (loadingScreen) loadingScreen.classList.remove("fadeOut");

    if(text == "Local Leaderboard") {
        selectedMode = "local";
        await showLocalLeaderboard();
    } else if(text == "Rapid") {
        selectedMode = "live_rapid";
        data = await getData("https://api.chess.com/pub/leaderboards");
        setList();
    } else if(text == "Daily") {
        selectedMode = "daily";
        data = await getData("https://api.chess.com/pub/leaderboards");
        setList();
    } else if(text == "Daily 960") {
        selectedMode = "daily960";
        data = await getData("https://api.chess.com/pub/leaderboards");
        setList();
    } else if(text == "Blitz") {
        selectedMode = "live_blitz";
        data = await getData("https://api.chess.com/pub/leaderboards");
        setList();
    } else if(text == "Bughouse") {
        selectedMode = "live_bughouse";
        data = await getData("https://api.chess.com/pub/leaderboards");
        setList();
    } else if(text == "Bullet") {
        selectedMode = "live_bullet";
        data = await getData("https://api.chess.com/pub/leaderboards");
        setList();
    } else if(text == "Crazyhouse") {
        selectedMode = "live_crazyhouse";
        data = await getData("https://api.chess.com/pub/leaderboards");
        setList();
    } else if(text == "King of the Hill") {
        selectedMode = "live_kingofthehill";
        data = await getData("https://api.chess.com/pub/leaderboards");
        setList();
    } else if(text == "3 Check") {
        selectedMode = "live_threecheck";
        data = await getData("https://api.chess.com/pub/leaderboards");
        setList();
    }
}

// Initialize with local leaderboard
selectedMode = "local";
            if(request.status == 200){
                let data =  JSON.parse(request.response);
                resolve(data);
            }else{
                console.log("error fetching data");
            }
        
        }
    });

    
}



async function main(){
    data = await getData("https://api.chess.com/pub/leaderboards");
    setList();
}

main();


async function setList(){
    let players = data[selectedMode];
    
    let list = document.getElementsByClassName("playerList")[0];
    list.innerHTML = "";

    for(let i = 0; i < players.length; i++){
        let playerItemRank = "<div class='playerItemRank'>" + "# " +players[i].rank +"</div>";
        let playerAvatar = "<div class='playerAvatar'>" + "<img src='" + players[i].avatar +"'height='100%'>" + "</div>";
        let playerTitle = "<div class='playerTitle'>" + players[i].title + "</div>";
        let userName = "<div class='userName'>" + players[i].username + "</div>";
        let ratingText = "<div class='Rating'> Rating: </div>";
        let rating = "<div class='userName' style='color: rgb(52, 52, 52); position: absolute;left: 80%; margin-top: 2vh;'>" + players[i].score + "</div>";

        let c = await getData(players[i].country);
        let country = "<div class='Country'>" + c.name + "</div>"

        if(players[i].title == undefined){
            playerTitle = "<div class='playerTitleBlank'>N</div>";        
        }

        let playerItem = "<div class='playerItem' id="+ players[i].url +">" + playerItemRank + playerAvatar + playerTitle + userName + ratingText + rating +country + "</div>" + "<hr class='lineSeparate'>";
        list.innerHTML += playerItem;

    }

    //finish loading
    let element = document.getElementsByClassName('LoadingScreen')[0];
    element.classList.toggle("fadeOut", true);

    console.log(document.getElementsByClassName('LoadingScreen')[0]);

    let allPlayers = document.getElementsByClassName("playerItem");
    for(let i = 0; i < allPlayers.length; i++){
        allPlayers[i].addEventListener("click", function(e){
            window.open(allPlayers[i].id)
        })
    }


}

function changeMode(text){
    let element = document.getElementsByClassName("selectedOption")[0];
    element.innerHTML = text + "<img src='Images/Icons/Dropdown.png' width='15px' style='padding-left: 5px'>";
    if(text == "Rapid"){selectedMode = "live_rapid";}
    else if(text == "Daily"){selectedMode = "daily";}
    else if(text == "Daily 960") {selectedMode = "daily960";}
    else if(text == "Blitz") {selectedMode = "live_blitz";}
    else if(text == "Bughouse") {selectedMode = "live_bughouse";}
    else if(text == "Bullet") {selectedMode = "live_bullet";}
    else if(text == "Crazyhouse") {selectedMode = "live_crazyhouse";}
    else if(text == "King of the Hill") {selectedMode = "live_kingofthehill";}
    else if(text == "3 Check") {selectedMode = "live_threecheck";}

    setList();
}